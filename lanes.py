"""Evaluate two independent line estimators on six pinned Udacity road frames."""
import hashlib
import json
import sys
from pathlib import Path
from urllib.request import urlopen

import cv2 as cv
import numpy as np

URL = "https://raw.githubusercontent.com/udacity/CarND-LaneLines-P1/master/test_images/"
ROI = np.array([[80,539],[425,315],[535,315],[930,539]], np.int32)


def estimate(image, paint):
    if paint:
        hsv = cv.cvtColor(image, cv.COLOR_BGR2HSV)
        edges = cv.inRange(hsv,(0,0,195),(180,65,255)) | cv.inRange(hsv,(14,75,105),(40,255,255))
    else:
        gray = cv.cvtColor(image, cv.COLOR_BGR2GRAY)
        edges = cv.Canny(cv.GaussianBlur(gray,(5,5),0),60,160)
    mask = cv.fillPoly(np.zeros_like(edges),[ROI],255)
    lines = cv.HoughLinesP(edges & mask,1,np.pi/180,20,minLineLength=25,maxLineGap=40)
    sides = [[],[]]
    if lines is not None:
        for x,y,u,v in lines[:,0]:
            if y == v:
                continue
            slope = (u-x)/(v-y)
            if 0.6 < abs(slope) < 2.6 and (x+u-960)*slope > 0:
                sides[int(slope>0)].append([x+slope*(row-y) for row in (360,480)])
    return [round(float(np.median(np.array(side)[:,i]))) if side else None
            for i in range(2) for side in sides]


def evaluate(cache):
    cache.mkdir(exist_ok=True,parents=True)
    frames = {}
    for name, ref in json.loads(Path("marks.json").read_text()).items():
        path = cache / (name+".jpg")
        raw = path.read_bytes() if path.exists() else urlopen(URL+path.name,timeout=30).read()
        if hashlib.sha256(raw).hexdigest() != ref["sha256"]:
            raise ValueError("Unexpected image bytes for "+name)
        if not path.exists():
            path.write_bytes(raw)
        frame = cv.imdecode(np.frombuffer(raw,np.uint8),cv.IMREAD_COLOR)
        frames[name] = dict(mark=ref["x"],edge=estimate(frame,False),paint=estimate(frame,True))
    report = {}
    for method in ("edge","paint"):
        errors = [abs(a-b) for f in frames.values() for a,b in zip(f[method],f["mark"]) if a is not None]
        report[method] = dict(points=len(errors),mae=round(sum(errors)/len(errors),2) if errors else None)
    return dict(summary=report,frames=frames)


if __name__ == "__main__":
    assert estimate(np.zeros((540,960,3),np.uint8),True)==[None]*4
    results = evaluate(Path(sys.argv[1] if len(sys.argv)>1 else "../road-cache"))
    print(json.dumps(results,indent=2))
