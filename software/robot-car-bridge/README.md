# Robot car bridge

Connects the Robot Car Pilot lesson to the class ELEGOO car over Wi-Fi, because a web page can't open the car's own connection. Needs
Node.js and this repository, and installs nothing.

```bash
npm run robot-car
```

Add `-- --mock` to try it with a simulated car, or `-- --lan` to let other devices on the network use it. The other options are at the top
of `robot-car-bridge.mjs`. The simulated car is the lesson's own (`assets/js/elegoo-car.js`).

Tests: `npm run test:robot-car`
