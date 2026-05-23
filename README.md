## Homewise: A Smart Property Discovery And Evaluation Platform

**Homewise** is an intelligent property discovery and evaluation platform that helps buyers make informed property decisions.

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [API Documentation](#api-documentation)
- [Project Structure](#project-structure)
- [Testing](#testing)

## Overview

HomeWise aims to streamline the property search process by integrating key data sources and applying smart filtering, scoring, and recommendation techniques. The goal is to empower users, especially first-time buyers or investors, with actionable insights to make informed decisions.

## Features

### Core Functionality

- **Advanced Property Search**:
    - Filter by price range, suburb, property type, bedrooms, land size
- **ML-Powered Recommendations**:
    - Intelligent property scoring based on user preferences and behavior
- **Suburb Analytics**: 
    - Price trends, schools, amenities, and demographic insights
- **Property Comparison**: 
    - Side-by-side comparison
- **Bookmark System**: 
    - Save favorite properties with personal notes
- **Interactive Maps**: 
    - Google Maps integration for property visualisation
- **Responsive Design**: 
    - Mobile-friendly interface using Material-UI

### Smart Recommendation Engine

The recommendation system uses a hybrid approach combining:
- **Machine Learning**:
    - ONNX-based LightGBM model for intelligent scoring
- **Collaborative Filtering**:
    - Item-based and user-based recommendations
- **Popularity-Based**:
    - Trending properties analysis
- **Content-Based**:
    - Property feature matching

### Evaluation Criteria

- Capital growth potential estimates
- Rental yield estimates
- School proximity and rankings
- Transport accessibility
- Infrastructure development

## Tech Stack

### Frontend
- **React 19.1.0** - Modern UI library with hooks and context
- **Material-UI (MUI)** - Comprehensive component library
- **React Router** - Client-side routing
- **Google Maps API** - Interactive property mapping
- **Recharts** - Data visualisation
- **Axios** - HTTP client

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web application framework
- **Prisma ORM** - Type-safe database client
- **PostgreSQL** - Relational database
- **JWT** - Authentication tokens
- **bcryptjs** - Password hashing
- **ONNX Runtime** - Machine learning inference

### DevOps & Tools
- **Docker** - Containerisation
- **Jest** - Testing framework
- **ESLint** - Code linting
- **Swagger** - API documentation
- **Prisma Studio** - Database administration

## Architecture

```
        ┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
        │   Frontend      │    │    Backend       │    │   Database      │
        │   (React)       │<-->│   (Express.js)   │<-->│  (PostgreSQL)   │
        │   Port: 3000    │    │   Port: 5000     │    │   Port: 5432    │
        └─────────────────┘    └──────────────────┘    └─────────────────┘
                                        |
                                        v
                               ┌──────────────────┐
                               │   ML Engine      │
                               │   (ONNX Model)   │
                               └──────────────────┘
```

### Key Components

- **Frontend**:
    - React SPA with Material-UI components
- **Backend API**:
    - RESTful Express.js server with JWT authentication
- **Database**:
    - PostgreSQL with Prisma ORM for type safety
- **ML Engine**:
    - ONNX runtime executing LightGBM model for recommendations
- **Authentication**:
    - JWT-based session management

## API Documentation

API documentation is available via Swagger UI at `/api-docs` when running the backend server.

### Key Endpoints

- `POST /api/auth/login` - User authentication
- `GET /api/properties` - Property search and filtering
- `GET /api/recommendations` - Personalised property recommendations
- `GET /api/suburbs/:name` - Suburb analytics and insights
- `POST /api/saved` - Bookmark properties

## Project Structure

```
homewise-repo/
├── frontend/                # React application
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # Route components
│   │   ├── services/        # API client
│   │   ├── context/         # React context providers
│   │   └── tests/           # Component tests
│   └── public/              # Static assets
├── backend/                 # Express.js API
│   ├── src/
│   │   ├── routes/          # API route handlers
│   │   ├── services/        # Business logic & ML engine
│   │   ├── middleware/      # Express middleware
│   │   ├── config/          # Configuration files
│   │   └── utils/           # Helper functions
│   ├── prisma/              # Database schema & migrations
│   ├── tests/               # API & unit tests
│   └── ml/                  # Machine learning pipeline
├── docs/                    # Project documentation
└── docker-compose.yml       # Container orchestration
```

## Testing

### Background

We use JestJS to test our code along with the help of Supertest for our backend testing. We prioritised hitting a high line coverage in our backend testing and hitting the top priority components and pages for our frontend testing.

NOTE1: Once you run testing, you will need to re-compose your docker before manual testing can begin on the site itself. This is because the tests are completely dockerised and will utilise backend containers in a way that requires a restart.

NOTE 2: If you are using macOS or Linux, you may not be able to run the `test:all` command and will need to test the frontend and backend separately using the [individual commands](#pick--choose-commands).

### Testing Commands & How to Test

#### Main Command

```bash
# 1. Start Docker Desktop App

# 2. Deploy Using Docker
docker-compose up --build

# 3. Run Tests in 2nd Terminal
npm run test:all
```
If you run this command in the root directory, it will automatically complete the following steps:
1. Start PostgreSQL database using Docker
2. Generate Prisma Client
3. Setup Test Database
4. Run Backend Tests (with Coverage)
5. Run Frontend Tests (with Coverage)

#### Pick & Choose Commands
```bash
npm run test:backend-only
npm run test:frontend-only
```
If you instead run these commands in the root directory, they will run their respective test batches with coverage.

#### Manual Process (if needed)

```bash
# 1. Start Docker Desktop App

# 2. Start DB
docker-compose up --build

# 3. Setup Backend
cd backend
npx prisma generate
npm run test:setup

# 4. Run Backend Testing
npm run test:coverage

# 5. Run Frontend Testing
cd ../frontend
npm test -- --coverage --watchAll=false
```

### Coverage

#### Backend Report for All Routes:
- 11 Test Suites: 11 Passing
- 138 Tests Total: 138 Tests Passing
- Statement Coverage: **91.81%**
- Line Coverage: **92.48%**

#### Frontend Report for Significant Files:
- 14 Test Suites: 14 Passing
- 281 Tests Total: 281 Tests Passing
- Statement Coverage: **77.8%**
- Line Coverage: **78.91%**