# When does the controller fail to stop?

## Implemented

The simulator varies speed, obstacle distance, weather, camera versus scan mode and two seeds on a blocked road. Each trial runs for at most 600 simulation frames. Failures sort first, then earlier termination and smaller clearance. Replay records every sixth frame and the failure frame.

## Run from this directory

Use Node.js 20+.

```sh
node study.js
```

From Node, call `require("./study").replay({speed:24,sky:"rain",distance:18,seed:17,mode:"camera"},true)` to obtain the recorded variables for a specific setup.

## Recorded findings

64 of 180 trials failed. The earliest recorded failure occurred after 36 frames in rain at 24 m/s with an 18 m starting distance. Each mode produced 8 failures in clear conditions, 14 in rain and 10 in fog. This grid measures simulated failures and cannot establish road safety.

## Tested and unverified

Replaying the selected case reproduced the outcome, frame count and clearance. Original simulation, scenario and stubbed UI tests passed.

Inspect [the implementation](study.js) and [the recorded output](study.json). This study is a separate command-line entry point. The original dashboard does not run it.

## Proposed only

Compare a grip-aware speed cap against this baseline on unseen roads and measure both failure rate and trip time.
