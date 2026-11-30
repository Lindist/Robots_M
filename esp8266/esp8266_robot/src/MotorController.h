#ifndef MOTOR_CONTROLLER_H
#define MOTOR_CONTROLLER_H

#include <Arduino.h>

/**
 * Controls the 4 differential-drive motor pins and tracks pin/action state.
 */
class MotorController {
public:
  MotorController(uint8_t m1Fwd, uint8_t m1Rev, uint8_t m2Fwd, uint8_t m2Rev);

  void begin();
  void move(const String& action);
  void stop();

  const String& getCurrentAction() const { return _currentAction; }
  String getPinsJson() const;

private:
  void setPins(int d1, int d2, int d5, int d6);

  uint8_t _m1Fwd;
  uint8_t _m1Rev;
  uint8_t _m2Fwd;
  uint8_t _m2Rev;

  String _currentAction = "STOP";
  int _d1 = 0;
  int _d2 = 0;
  int _d5 = 0;
  int _d6 = 0;
};

#endif
