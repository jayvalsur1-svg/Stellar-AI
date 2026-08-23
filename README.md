# 🌌 Stellar AI

**Stellar AI** is a full-stack astronomical classification engine that uses Machine Learning to classify different types of stars and visualize the prediction through an immersive 3D galaxy experience.

Instead of showing a simple ML prediction, Stellar AI connects the **Machine Learning model, FastAPI backend, and Three.js frontend** to create an interactive visualization of the result.

## ✨ Features

* 🧠 Machine Learning-based star classification
* ⭐ Classification of 6 different star types
* 🎯 **100% accuracy on the train-test split**
* ⚙️ FastAPI backend for real-time predictions
* 🎨 Interactive 3D visualization with Three.js
* 🌌 Procedurally generated spiral galaxy
* ✨ Glowing star particles and visual effects
* 🚀 Hyperspace warp animation
* 🔗 Real-time communication between frontend and ML backend

## 🧠 Machine Learning

The classification model is trained using **Scikit-Learn** on stellar properties such as:

* Star Temperature
* Star Radius
* Absolute Magnitude
* Star Luminosity

The model classifies stars into **6 different categories**, ranging from Red Dwarfs to Hyper Giants.

### 📊 Model Performance

The trained classification model achieved:

**Accuracy: 100%**

This result was measured using the **train-test split** during model evaluation.

## ⚙️ Tech Stack

### Machine Learning

* Python
* Scikit-Learn
* Pandas
* NumPy

### Backend

* FastAPI
* Python
* REST API

### Frontend

* HTML
* CSS
* Vanilla JavaScript
* Three.js
* WebGL
* GLSL Shaders

## 🔄 How It Works

```text
User Input
    ↓
Frontend
    ↓
FastAPI Backend
    ↓
Machine Learning Model
    ↓
Star Classification
    ↓
Prediction Response
    ↓
Three.js Visualization
    ↓
3D Galaxy Experience
```

## 🚀 Project Goal

Most Machine Learning projects end up as a Jupyter Notebook or a simple JSON API.

The goal of Stellar AI was to take the Machine Learning model further by combining it with a complete full-stack application and an interactive 3D experience.

Instead of simply returning:

```text
Prediction: Red Dwarf
```

Stellar AI visualizes the prediction inside a procedural 3D galaxy.

## 📁 Project Structure

```text
Stellar-AI/
│
├── backend/
│   ├── model/
│   ├── main.py
│   └── requirements.txt
│
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── dataset/
│   └── stars.csv
│
├── README.md
└── requirements.txt
```

## 🛠️ Installation

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/Stellar-AI.git
cd Stellar-AI
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Start the FastAPI server

```bash
uvicorn backend.main:app --reload
```

### 4. Open the frontend

Open the frontend in your browser and connect it to the running FastAPI server.

## 🔮 Future Improvements

* Improve model robustness with additional datasets
* Add more astronomical object classifications
* Add model performance visualization
* Integrate real astronomical data
* Improve WebGL performance
* Deploy the complete application

## 👨‍💻 Author

**Jay Valsur**

Built by combining:

**Machine Learning + FastAPI + 3D Web Development**

## 📄 License

This project is available under the MIT License.
