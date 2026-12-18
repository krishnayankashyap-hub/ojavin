/*
 * OJAVIN UNIT B — Pulse-Diag 3-Min Kelvin Battery Screener Firmware
 * Target Board: ESP32-C3 SuperMini (HW-466AB) — USB CDC On Boot: ENABLED
 *
 * Arduino IDE Setup:
 *   1. Board: "ESP32C3 Dev Module" -> Tools -> USB CDC On Boot: "Enabled"
 *   2. Libraries (Library Manager):
 *        - Adafruit ADS1X15
 *        - Adafruit SSD1306 + Adafruit GFX Library
 *        - OneWire + DallasTemperature
 *
 * Wiring Map (Breadboard Plug-and-Play):
 *   Power Rails:
 *     - ESP32-C3 3.3V -> ADS1115 VDD, SSD1306 VCC, DS18B20 Red (VCC)
 *     - ESP32-C3 5V   -> 5V Relay Module VCC (needed for relay coil!)
 *     - ESP32-C3 GND  -> Common GND (ADS1115 GND, ADDR, SSD1306 GND, DS18B20 Black, Relay GND)
 *   I2C Bus:
 *     - GPIO 6 -> ADS1115 SDA + OLED SDA
 *     - GPIO 7 -> ADS1115 SCL + OLED SCL
 *   Sensors & Control:
 *     - GPIO 4 -> DS18B20 Yellow (DATA) + 10kOhm Pull-up Resistor to 3.3V
 *     - GPIO 3 -> 5V Relay Module IN (Load Pulse Trigger)
 *     - GPIO 5 -> Optional Start Pushbutton (to GND)
 *   4-Wire Kelvin Analog Inputs (NEVER exceed 3.3V on ADS1115 pins!):
 *     - Sense Clip (+) -> Voltage Divider -> ADS1115 A0
 *     - Sense Clip (-) -> Common GND      -> ADS1115 A1 (tied to GND or Batt-)
 *     - Load Resistor Top (after Relay) -> Voltage Divider -> ADS1115 A2
 *       * For 3.2V 32700 Cell: 2:1 Divider (10k + 10k) + 2.5 Ohm Load Bank (4x 10 Ohm 2W parallel)
 *       * For 12V Pack:        11:1 Divider (100k + 10k) + 25 Ohm Load Bank (4x 100 Ohm 2W parallel)
 *       * TIP: If you keep the 11:1 Divider permanently for both 3.2V & 12V, set DIV_CELL = 11.0f below.
 */

#include <Wire.h>
#include <Adafruit_ADS1X15.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <OneWire.h>
#include <DallasTemperature.h>

#define PIN_RELAY       3
#define PIN_DS18B20     4
#define PIN_START_BTN   5
#define PIN_SDA         6
#define PIN_SCL         7

// Most opto-isolated 5V Relay boards trigger on LOW. Change if yours triggers on HIGH.
#define RELAY_ON        LOW
#define RELAY_OFF       HIGH

// Divider & Load Resistor Calibration
static float DIV_CELL    = 2.0f;    // Change to 11.0f if using 100k+10k universally
static float DIV_PACK12V = 11.0f;   // 100k + 10k
static float R_LOAD_3V   = 2.50f;   // 4x 10 Ohm 2W in parallel
static float R_LOAD_12V  = 25.00f;  // 4x 100 Ohm 2W in parallel

Adafruit_ADS1115 ads;
Adafruit_SSD1306 display(128, 64, &Wire, -1);
OneWire oneWire(PIN_DS18B20);
DallasTemperature tempSensor(&oneWire);

bool adsReady = false;
bool oledReady = false;
String currentMode = "CELL3V";  // "CELL3V" or "PACK12V"

float getDividerRatio() {
  return currentMode == "PACK12V" ? DIV_PACK12V : DIV_CELL;
}

float getLoadOhms() {
  return currentMode == "PACK12V" ? R_LOAD_12V : R_LOAD_3V;
}

int getSeriesCells() {
  return currentMode == "PACK12V" ? 3 : 1;
}

float readBattVoltage() {
  if (!adsReady) return 0.0f;
  double sumV = 0.0;
  const int samples = 32;
  for (int i = 0; i < samples; i++) {
    int16_t raw = ads.readADC_SingleEnded(0);
    sumV += ads.computeVolts(raw);
  }
  return (float)(sumV / samples) * getDividerRatio();
}

float readLoadCurrentA(float battFallbackV) {
  if (!adsReady) return 0.0f;
  double sumV = 0.0;
  const int samples = 16;
  for (int i = 0; i < samples; i++) {
    int16_t raw = ads.readADC_SingleEnded(2);
    sumV += ads.computeVolts(raw);
  }
  float loadSenseV = (float)(sumV / samples) * getDividerRatio();
  // If A2 is wired across load resistor, use true Ohm's law on resistor; otherwise fallback cleanly.
  float measuredV = loadSenseV > 0.25f ? loadSenseV : battFallbackV;
  return measuredV / getLoadOhms();
}

float readTempC() {
  tempSensor.requestTemperatures();
  float t = tempSensor.getTempCByIndex(0);
  if (t == DEVICE_DISCONNECTED_C || t < -10.0f || t > 110.0f) {
    return 29.0f;
  }
  return t;
}

void drawScreen(const String &title, float volts, float amps, float tempC, const String &foot) {
  if (!oledReady) return;
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 0);
  display.println(title);
  display.drawLine(0, 10, 127, 10, SSD1306_WHITE);
  display.setTextSize(2);
  display.setCursor(0, 16);
  display.printf("%.3fV\n", volts);
  display.setTextSize(1);
  display.setCursor(0, 38);
  display.printf("I: %.2fA  T: %.1fC\n", amps, tempC);
  display.setCursor(0, 52);
  display.println(foot);
  display.display();
}

void emitSample(float sec, const char *phase, float v, float i, float t) {
  Serial.printf(
    "{\"type\":\"sample\",\"sec\":%.1f,\"phase\":\"%s\",\"voltage_v\":%.4f,\"current_a\":%.3f,\"temp_c\":%.2f}\n",
    sec, phase, v, i, t
  );
}

void runPulseSequence(bool quick15s) {
  unsigned long restMs  = quick15s ? 3000UL  : 25000UL;
  unsigned long pulseMs = quick15s ? 7000UL  : 95000UL;
  unsigned long relaxMs = quick15s ? 5000UL  : 60000UL;
  unsigned long stepMs  = quick15s ? 500UL   : 2500UL;

  unsigned long t0 = millis();
  float tempStart = readTempC();
  float ocvSum = 0.0f;
  int ocvCount = 0;

  // Phase 1: OCV_REST
  digitalWrite(PIN_RELAY, RELAY_OFF);
  while (millis() - t0 < restMs) {
    float elapsed = (millis() - t0) / 1000.0f;
    float v = readBattVoltage();
    float t = readTempC();
    ocvSum += v;
    ocvCount++;
    emitSample(elapsed, "OCV_REST", v, 0.0f, t);
    drawScreen("1/3 OCV REST", v, 0.0f, t, currentMode);
    delay(stepMs);
  }
  float restingOcv = ocvCount > 0 ? (ocvSum / ocvCount) : readBattVoltage();

  // Phase 2: DCIR_PULSE
  digitalWrite(PIN_RELAY, RELAY_ON);
  delay(80);  // Wait for relay contact settle
  unsigned long pStart = millis();
  float loadedSum = 0.0f;
  float currSum = 0.0f;
  int pulseCount = 0;

  while (millis() - pStart < pulseMs) {
    float elapsed = (millis() - t0) / 1000.0f;
    float v = readBattVoltage();
    float i = readLoadCurrentA(v);
    float t = readTempC();
    loadedSum += v;
    currSum += i;
    pulseCount++;
    emitSample(elapsed, "DCIR_PULSE", v, i, t);
    drawScreen("2/3 DCIR PULSE", v, i, t, "Load Active");
    delay(stepMs);
  }
  float minLoadedV = pulseCount > 0 ? (loadedSum / pulseCount) : readBattVoltage();
  float avgCurrentA = pulseCount > 0 ? (currSum / pulseCount) : (minLoadedV / getLoadOhms());
  float pulseDropV = max(0.002f, restingOcv - minLoadedV);

  // Phase 3: RELAXATION
  digitalWrite(PIN_RELAY, RELAY_OFF);
  unsigned long rStart = millis();
  float finalRelaxV = minLoadedV;
  float tempEnd = tempStart;

  while (millis() - rStart < relaxMs) {
    float elapsed = (millis() - t0) / 1000.0f;
    finalRelaxV = readBattVoltage();
    tempEnd = readTempC();
    emitSample(elapsed, "RELAXATION", finalRelaxV, 0.0f, tempEnd);
    drawScreen("3/3 RELAXATION", finalRelaxV, 0.0f, tempEnd, "Recovering...");
    delay(stepMs);
  }

  float recoveryV = max(0.0f, finalRelaxV - minLoadedV);
  float dcirMohm = (pulseDropV / max(0.1f, avgCurrentA)) * 1000.0f;

  Serial.printf(
    "{\"type\":\"summary\",\"chemistry\":\"%s\",\"series_cells\":%d,\"resting_ocv_v\":%.4f,\"pulse_current_a\":%.3f,\"pulse_drop_v\":%.4f,\"relaxation_recovery_v\":%.4f,\"temp_start_c\":%.2f,\"temp_end_c\":%.2f}\n",
    currentMode == "PACK12V" ? "NMC" : "LFP",
    getSeriesCells(),
    restingOcv,
    avgCurrentA,
    pulseDropV,
    recoveryV,
    tempStart,
    tempEnd
  );

  char buf[32];
  snprintf(buf, sizeof(buf), "DCIR: %.1f mOhm", dcirMohm);
  drawScreen("TEST COMPLETE", restingOcv, avgCurrentA, tempEnd, buf);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_RELAY, OUTPUT);
  digitalWrite(PIN_RELAY, RELAY_OFF);
  pinMode(PIN_START_BTN, INPUT_PULLUP);

  Wire.begin(PIN_SDA, PIN_SCL);
  tempSensor.begin();

  adsReady = ads.begin(0x48);
  if (adsReady) {
    ads.setGain(GAIN_TWO);  // +/- 2.048V FSR (0.0625 mV/LSB)
    ads.setDataRate(RATE_ADS1115_128SPS);
  }

  oledReady = display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  if (oledReady) {
    drawScreen("OJAVIN UNIT B", 0.0f, 0.0f, 0.0f, adsReady ? "ADS1115 Ready" : "Check I2C");
  }
}

void loop() {
  if (Serial.available()) {
    String cmd = Serial.readStringUntil('\n');
    cmd.trim();
    if (cmd == "MODE:CELL3V") {
      currentMode = "CELL3V";
    } else if (cmd == "MODE:PACK12V") {
      currentMode = "PACK12V";
    } else if (cmd == "START_QUICK") {
      runPulseSequence(true);
    } else if (cmd == "START_FULL") {
      runPulseSequence(false);
    }
  }

  if (digitalRead(PIN_START_BTN) == LOW) {
    delay(40);
    if (digitalRead(PIN_START_BTN) == LOW) {
      runPulseSequence(true);
    }
  }

  static unsigned long lastHeartbeat = 0;
  if (millis() - lastHeartbeat >= 1200) {
    lastHeartbeat = millis();
    float v = readBattVoltage();
    float t = readTempC();
    Serial.printf("{\"type\":\"idle\",\"voltage_v\":%.4f,\"temp_c\":%.2f,\"mode\":\"%s\"}\n", v, t, currentMode.c_str());
    drawScreen("OJAVIN PULSE-DIAG", v, 0.0f, t, "Ready (" + currentMode + ")");
  }
}
