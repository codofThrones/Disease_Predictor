# Notebooks

This directory contains Jupyter notebooks used for data exploration, model training, and evaluation.

## Contents

Place your training notebooks here, for example:

- `01_eda.ipynb` — Exploratory Data Analysis on the NLICE dataset
- `02_training.ipynb` — Model training (Random Forest, XGBoost, Decision Tree, Logistic Regression, Naive Bayes)
- `03_evaluation.ipynb` — Model evaluation and comparison

## Model Performance

| Model | F1 Score | Notes |
|---|---|---|
| XGBoost | 97.25% | Best performer, 7.5 MB |
| Random Forest | 96.34% | Strong, 112 MB |
| Logistic Regression | 95.12% | Fast & lightweight, 99 KB |
| Decision Tree | ~93% | Most interpretable, 178 KB |
| Naive Bayes | ~90% | Fastest inference, 191 KB |

## Dataset

Trained on the **NLICE (National Library of Intelligent Clinical Expertise)** dataset from Kaggle.
