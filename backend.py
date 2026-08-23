import pickle
with open('Stars_Type_classification.pkl','rb') as m:
    model=pickle.load(m)
from pydantic import BaseModel,field_validator,Field
from typing import Annotated
class star(BaseModel):
    Temperature:Annotated[float,Field(description='Temperature of star',examples=[3752])]
    Intrinsic_Brightness:Annotated[float,Field(description='how bright the star actually is, regardless of how far away it is from Earth',examples=[209000.0])]
    Relative_Radius:Annotated[float,Field(description='Radius measures the physical size of the star from its core to its outer edge.',examples=[955.0])]
    Absolute_Magnitude:Annotated[float,Field(description='Absolute Magnitude (A_M) is a standardized measurement of a stars true visual brightness, using an inverted scale where lower and negative numbers indicate a brighter star.',examples=[-11.24])]
    Color:Annotated[str,Field(description='color of star',examples=['Red'])]
    Spectral_Class:Annotated[str,Field(description='Spectral Class is a letter-based grading system (such as O, B, A, F, G, K, M) that categorizes a star based on its surface temperature and the chemical elements present in its atmosphere.',examples=['M'])]
from fastapi import FastAPI
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
app=FastAPI()
from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
import pandas as pd
import numpy as np
@app.post('/predict')
def prediction(data:star):
    sample=pd.DataFrame([{
        'Temperature':data.Temperature,
        'L':data.Intrinsic_Brightness,
        'R':data.Relative_Radius,
        'A_M':data.Absolute_Magnitude,
        'Color':data.Color,
        'Spectral_Class':data.Spectral_Class
    }])
    predict_result = float(model.predict(sample)[0])
    if predict_result == 0:
        return JSONResponse(status_code=200,content={'star_type':'Red Dwarf'})
    if predict_result == 1:
        return JSONResponse(status_code=200,content={'star_type':'Brown Dwarf'})
    if predict_result == 2:
        return JSONResponse(status_code=200,content={'star_type':'White Dwarf'})
    if predict_result == 3:
        return JSONResponse(status_code=200,content={'star_type':'Main Sequence'})
    if predict_result == 4:
        return JSONResponse(status_code=200,content={'star_type':'Super Giants'})
    if predict_result == 5:
        return JSONResponse(status_code=200,content={'star_type':'Hyper Giants'})
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split

@app.get('/model_info')
def info():
    data=pd.read_csv('Stars.csv')
    x_train,x_test,y_train,y_test=train_test_split(data.drop(columns=['Type']),data['Type'],test_size=0.2)
    prediction1=model.predict(x_test)
    score=accuracy_score(y_test,prediction1)
    return JSONResponse(status_code=200,content={'Accuracy score of model ' : f"{float(score*100)}%"})

app.mount("/", StaticFiles(directory="frontend", html=True), name="static")