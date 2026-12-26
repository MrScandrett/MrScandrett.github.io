---
paths:
  - "assets/js/elegoo-*"
  - "software/robot-car-bridge/**"
  - "lessons/computer-science/robotics/robot-car-pilot.html"
  - "tests/elegoo-car.test.mjs"
---

# ELEGOO robot car

## ELEGOO robot car (Robot Car Pilot lesson)

`lessons/computer-science/robotics/robot-car-pilot.html` drives the class ELEGOO Smart Robot Car
V4.0. `assets/js/elegoo-car.js` holds the JSON protocol (taken from ELEGOO's firmware), the
Bluetooth/Wi-Fi/USB/simulator links, and `SimCar`, which obeys the same commands. Browsers
can't open the car's raw TCP port, so Wi-Fi goes through `npm run robot-car`
(`software/robot-car-bridge/robot-car-bridge.mjs`, zero dependencies, `--mock` for no car). Tests:
`npm run test:robot-car`.
