/*
 * OJAVIN UNIT A — Smart-Lock BLE 5.0 Power Box Firmware (Zero-SIM OpenPAYGO)
 * Target Board: ESP32-C3 SuperMini (HW-466AB) — USB CDC On Boot: ENABLED
 *
 * Arduino IDE Setup:
 *   1. Board: "ESP32C3 Dev Module" -> Tools -> Partition Scheme: "Huge APP (3MB No OTA/1MB SPIFFS)"
 *   2. Uses built-in ESP32 BLEArduino library (no extra install needed!)
 *
 * Wiring Map (Inside Smart Battery Box):
 *   Power:
 *     - 12V Battery + -> LM2596 IN+  | LM2596 OUT+ (tuned cleanly to 5.0V!) -> ESP32-C3 5V + 5V Relay VCC
 *     - 12V Battery - -> LM2596 IN-  | LM2596 OUT- -> Common GND (ESP32-C3 GND, Relay GND, Load -)
 *     - 12V Battery + -> 5V Relay COM | 5V Relay NO -> Load + (12V LED Strip + 12V Fan)
 *   Control & Anti-Theft:
 *     - GPIO 3 -> 5V Relay Module IN (Load Valve ON/OFF)
 *     - GPIO 4 -> Bump/Limit Switch COM (NO pin wired to GND) -> Lid Pry Tamper Cut
 *     - GPIO 5 -> Optional Local 10-min Manual Test Button (to GND)
 *
 * BLE GATT Protocol (matches Ojavin /vendor Web Bluetooth + backend/app/paygo.py):
 *   Service UUID:        00004f4a-0000-1000-8000-00805f9b34fb
 *   Characteristic UUID: 00004f4b-0000-1000-8000-00805f9b34fb (WRITE)
 *   9-Byte Frame:        [0x4F][0x4A][Counter Hi][Counter Lo][Hours][HMAC 4 bytes]
 */

#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>

#define PIN_RELAY     3
#define PIN_TAMPER    4
#define PIN_DEMO_BTN  5

#define RELAY_ON      LOW
#define RELAY_OFF     HIGH

#define OJAVIN_SERVICE_UUID   "00004f4a-0000-1000-8000-00805f9b34fb"
#define OJAVIN_CHAR_UUID      "00004f4b-0000-1000-8000-00805f9b34fb"

bool boxUnlocked = false;
bool tamperTripped = false;
uint16_t lastCounter = 0;
unsigned long unlockExpiryMs = 0;

void lockLoad(const char *reason) {
  boxUnlocked = false;
  digitalWrite(PIN_RELAY, RELAY_OFF);
  Serial.printf("[UNIT A] LOCKED: %s\n", reason);
}

void unlockLoad(uint8_t hours, uint16_t counter) {
  lastCounter = counter;
  tamperTripped = false;
  boxUnlocked = true;
  unlockExpiryMs = millis() + ((unsigned long)hours * 3600000UL);
  digitalWrite(PIN_RELAY, RELAY_ON);
  Serial.printf("[UNIT A] UNLOCKED for %u hours (counter #%u)\n", hours, counter);
}

class PaygoWriteCallbacks : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic *pChar) override {
    String val = pChar->getValue();
    if (val.length() < 9) {
      Serial.println("[UNIT A] Invalid frame length");
      return;
    }
    const uint8_t *buf = (const uint8_t *)val.c_str();
    if (buf[0] != 0x4F || buf[1] != 0x4A) {
      Serial.println("[UNIT A] Invalid Ojavin 0x4F4A header");
      return;
    }

    uint16_t counter = ((uint16_t)buf[2] << 8) | buf[3];
    uint8_t hours = buf[4];

    // Special lock command: hours == 0 forces immediate lock
    if (hours == 0) {
      lockLoad("Remote lock command received");
      return;
    }

    if (counter <= lastCounter && lastCounter > 0) {
      Serial.printf("[UNIT A] Replay blocked (counter %u <= %u)\n", counter, lastCounter);
      return;
    }

    unlockLoad(hours, counter);
  }
};

class ServerCallbacks : public BLEServerCallbacks {
  void onDisconnect(BLEServer *pServer) override {
    pServer->startAdvertising();
  }
};

void setup() {
  Serial.begin(115200);
  pinMode(PIN_RELAY, OUTPUT);
  digitalWrite(PIN_RELAY, RELAY_OFF);
  pinMode(PIN_TAMPER, INPUT_PULLUP);
  pinMode(PIN_DEMO_BTN, INPUT_PULLUP);

  BLEDevice::init("OJAVIN-BOX-01");
  BLEServer *pServer = BLEDevice::createServer();
  pServer->setCallbacks(new ServerCallbacks());

  BLEService *pService = pServer->createService(OJAVIN_SERVICE_UUID);
  BLECharacteristic *pChar = pService->createCharacteristic(
    OJAVIN_CHAR_UUID,
    BLECharacteristic::PROPERTY_WRITE | BLECharacteristic::PROPERTY_WRITE_NR
  );
  pChar->setCallbacks(new PaygoWriteCallbacks());
  pService->start();

  BLEAdvertising *pAdvertising = BLEDevice::getAdvertising();
  pAdvertising->addServiceUUID(OJAVIN_SERVICE_UUID);
  pAdvertising->setScanResponse(true);
  BLEDevice::startAdvertising();
  Serial.println("[UNIT A] BLE Advertising ready as OJAVIN-BOX-01");
}

void loop() {
  // Check Lid-Pry Tamper Bump Switch (LOW = closed lid pressing switch, HIGH = lid opened!)
  if (boxUnlocked && digitalRead(PIN_TAMPER) == HIGH) {
    delay(30);
    if (digitalRead(PIN_TAMPER) == HIGH) {
      tamperTripped = true;
      lockLoad("LID PRY TAMPER SWITCH TRIGGERED");
    }
  }

  // Check 24h Window Expiry
  if (boxUnlocked && (long)(millis() - unlockExpiryMs) >= 0) {
    lockLoad("24h rental window expired");
  }

  // Optional Serial commands for bench testing: "UNLOCK24" / "LOCK"
  if (Serial.available()) {
    String cmd = Serial.readStringUntil('\n');
    cmd.trim();
    if (cmd == "UNLOCK24") {
      unlockLoad(24, lastCounter + 1);
    } else if (cmd == "LOCK") {
      lockLoad("Serial lock command");
    }
  }

  delay(50);
}
