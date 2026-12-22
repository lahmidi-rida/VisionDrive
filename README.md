# VisionDrive

How much speed should a controller give up when it can only detect an obstacle 25 metres ahead? VisionDrive pairs a browser driving simulator with reproducible experiments on braking and lane tracking.

**Try the failure case.** Open index.html, choose **Try 25 m in rain**, and let the car stop. Disable the speed limit and emergency brake, then restart. With the same 22 m/s target the standard controller hits the roadblock. The limited run peaks at 13.82 m/s and stops with 2.99 m of clearance.

| Experiment | Measured outcome |
| --- | --- |
| [Standard simulation](results.json) | 162 runs, no failures |
| [Short stopping distances](STUDY.md) | 64 failures in 180 runs with nonzero initial speeds |
| [Restricted detection range](visibility.json) | 17 failures in 36 standard runs, zero in 36 limited runs |
| [Six highway images](lanes.json) | 8.25 px mean absolute horizontal error for edges, 7.67 px for paint |

These experiments answer different questions. A simulated pass rate cannot establish real-world driving accuracy.

## Restricted detection range

[Run the comparison](visibility.js) with `node visibility.js`. Starting from rest, the camera controller approaches a roadblock at 130 m. The obstacle becomes visible to longitudinal control at a bumper gap of 15, 25, 40 or 60 m. The simulated driver view still shows the scene. Each pair shares a weather preset, target speed (16, 22 or 30 m/s), seed 47 and 30-second time limit. The original trials retain unlimited detection range and disabled protection.

For grip g and range R, the optional cap is sqrt(14 g max(0, R - 4)) m/s. This reserves four metres beyond ideal constant-deceleration stopping distance. Emergency braking requests full deceleration when closing within the difference in stopping distances plus two metres, assuming equal braking ability. Manual controls override both.

Mean time to reach 100 m increased from **9.90 to 10.43 seconds**. All runs reached that point. No emergency intervention occurred in this grid, so the improvement came from slowing down early. A separate unit test starts too close at 20 m/s to exercise emergency braking. This is a single road and seed with ideal obstacle measurements. Testing unseen roads and sensing delays remains future work.

## Highway image check

[lanes.py](lanes.py) compares grayscale Canny edges with white and yellow HSV masks. Both use the same road region, probabilistic Hough lines and median horizontal position per side. These are offline image baselines independent of the simulated steering sensors.

[Reference marks](marks.json) are approximate visual estimates made on a half-size grid before running the detectors. Coordinates are left then right at rows 360 and 480 in the original 960 x 540 frames, interpolating dashed gaps. Both methods returned 24 of 24 positions. The 0.58 px difference is smaller than plausible marking uncertainty. There is no basis here for ranking the methods on new roads.

Run `python -m pip install numpy==2.3.2 opencv-python==4.13.0.92` then `python lanes.py` with Python 3.13. The script downloads six [Udacity test images](https://github.com/udacity/CarND-LaneLines-P1/tree/master/test_images) into a sibling road-cache folder, checks their SHA-256 values and prints predictions. Photos are excluded from this repository. The dashboard uses the saved results. This small diagnostic has no independent ground-truth labels.

![Perspective scene ten seconds into a parked car pass](drive.svg)

## Start driving

Open **index.html** in a desktop or mobile browser. The simulation starts automatically and needs no server, package installation or internet connection.

1. Start with **Parked car · pass** and watch the vehicle move right, pass the stopped car and return. Switch between the chase and driver cameras.
2. Select **Both lanes blocked**. The vehicle should brake and stop behind the obstacle. Compare the lead gap with the previous maneuver.
3. Select **Camera outage**. From 7 through 11 seconds, the lane estimate is unavailable. The controller brakes, holds heading and resumes sensing after the outage.
4. Switch to **Fog** or raise pixel dropout. Compare **Pixel camera** with **Original scanline**. The white markings in the sensor panel are inputs. The teal points overlay accepted estimates.
5. Export a CSV trace or open **Benchmarks** to download the recorded trials. The live controls do not modify the benchmark.

Changing traffic, weather or sensor restarts the simulation. Weather restores its default grip and dropout. Restart keeps the sliders. Disable the controller for manual arrow-key driving or hold a touch control. The simulator stops a failed trial after a collision or permitted-corridor departure.

## Measurement

The recorded experiment contains 162 deterministic runs at 60 simulation steps per second. Each combination of six scenarios, three weather presets and three sensors uses seeds 47, 81 and 103. The target is 22 m/s. Runs last up to 30 simulated seconds. See [per-trial data](results.json) and [experiment runner](benchmark.js).

| Sensor | Weather | Mean tracking RMSE | Missing estimates / 32,400 steps | Failed runs |
|---|---|---:|---:|---:|
| scan | clear | 0.142 m | 720 | 0/18 |
| scan | rain | 0.161 m | 731 | 0/18 |
| scan | fog | 0.158 m | 783 | 0/18 |
| camera | clear | 0.142 m | 720 | 0/18 |
| camera | rain | 0.147 m | 801 | 0/18 |
| camera | fog | 0.137 m | 1775 | 0/18 |
| learned | clear | 0.142 m | 720 | 0/18 |
| learned | rain | 0.147 m | 801 | 0/18 |
| learned | fog | 0.137 m | 1775 | 0/18 |

Tracking RMSE is the square root of the mean squared lateral distance from the planned path within each run. Rows average the recorded trial RMSEs. Each row includes three forced outages totaling 720 missing estimates. In fog, the camera had 1,055 additional misses versus 63 for the scanline. Rejecting incomplete observations can make the vehicle slow down, so lower error alone does not establish better performance. Distance traveled is included in the raw data.

The sample is too small and scripted to estimate road safety. A useful follow-up would keep speed fixed, vary contrast separately from dropout and evaluate previously unseen road geometries.

## How it works

- **sim.js** retains the original curved road, seeded scanline baseline, speed-dependent lookahead, longitudinal following and fixed-step integration. A smooth reference offset schedules the lane change. The adjacent lane must be empty in the scripted pass scenario. If both lanes are blocked, the controller follows the stationary lead car.
- **camera.js** creates a separate 240 × 84 grayscale ground-plane image with ideal yaw stabilization. Pixel runs are thresholded, merged and checked against 3.9 m lane spacing. A local linear fit estimates the lane center at the lookahead distance. The detector consumes pixel data. The simulator supplies the road geometry to the image generator only for this sensing path.
- **scene.js** projects 3D road, vehicle and scenery vertices onto a 2D canvas. The visual camera is independent of the grayscale sensor. The teal guide shows the current reference offset. A stopped traffic vehicle has bright rear lights.
- **scenarios.js** supplies moving traffic, a clear pass, blocked lanes, sudden lead braking and a four-second sensor outage. Rain and fog change the visual scene, grip, paint contrast and pixel dropout.
- **app.js** controls the dashboard. CSV rows record time, distance, speed, error, gap, controller state, lateral reference, requested bounded acceleration and maneuver phase. The trace retains approximately five minutes. A blank gap means no tracked lead vehicle.

## Reproduce and test

With Node.js 22 or later, run from this folder

```sh
node test.js
node test_lab.js
node test_visibility.js
node benchmark.js
node snapshot.js
node build.js
node test_ui.js
```

The original tests cover dry and wet following, total sensor loss and an unavoidable impact. The extended tests reproduce the recorded results, exercise the pass and stop maneuvers, check the camera geometry and validate projected coordinates. The UI test exercises the standalone event handlers with DOM stubs. The GitHub workflow adds a Playwright browser check and captures screenshots.

## Scope

This is a single-road educational model. The camera uses synthetic markings without traffic occlusion, camera shake or real imagery. Obstacle positions and speeds are supplied by the simulator. The pass is a predefined maneuver, not a general traffic planner. Steering uses a bounded yaw rate, contact uses axis-aligned envelopes, and the departure rule checks vehicle center position. Only the optional pixel classifier is trained. Traffic recognition and planning are scripted.


## Crossing and learned detector

Signalized crossing introduces a cross street and an animated pedestrian. A scripted red signal holds the automatic controller until 16 seconds. The pedestrian follows a predetermined path. Running the red ends a manual trial. This is not a pedestrian detector.

Run python train.py with NumPy and scikit-learn to reproduce paint.json. The logistic classifier learns intensity and contrast from 20,000 generated examples. Its 5,000 synthetic holdout pixels are independent of the driving trials. Trained and fixed camera modes produced identical driving metrics on this simple rendering. Rebuild with node build.js after changes.

The optional movie.js renderer requires the Node sharp package. It writes 960 × 540 raw RGB frames to stdout for FFmpeg at 15 fps.
