"""Learn a lane-paint pixel classifier on simulated intensity and local contrast."""
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_score, recall_score
import numpy as np
import json

rng=np.random.default_rng(47)
def batch(n):
    paint=rng.random(n)<.18
    road=rng.uniform(20,100,n)
    x=np.clip(road+paint*rng.uniform(60,170,n)+rng.normal(0,16,n),0,255)
    neighbor=road+rng.normal(0,10,n)
    return np.column_stack([x,x-neighbor]),paint

X,y=batch(20000)
model=LogisticRegression().fit(X,y)
X,y=batch(5000)
pred=model.predict(X)
out=dict(weights=model.coef_[0].tolist(),bias=model.intercept_[0],
         synthetic_precision=precision_score(y,pred),synthetic_recall=recall_score(y,pred))
open('paint.json','w').write(json.dumps(out,indent=2))
