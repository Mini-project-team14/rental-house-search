# Rental House and PG Search Engine

**Theme:** Multiprocess Search Engine with Persistent Index

## 1. Project Introduction

The **Rental House and PG Search Engine** is a college mini project designed to help students and working professionals discover rental houses and Paying Guest (PG) accommodations quickly and accurately through a dedicated multi-engine search architecture.

## 2. Problem Being Solved

Finding suitable rental houses and PG accommodations often requires filtering across multiple criteria (location, rent, room type, amenities, availability) on slow or poorly structured listings. This project addresses that problem by separating index persistence, web communication, multiprocess search execution, and search/ranking logic into four clear, modular engines.

## 3. Approved Technology Stack

| Component | Technology |
|---|---|
| Frontend | React |
| Backend | Node.js |
| Backend Framework | Express.js |
| Database | PostgreSQL |
| E3 Implementation | C++ |
| E4 Implementation | JavaScript |
| Development OS | Windows |

> **Note:** The IPC mechanism for **E3 (Multiprocess Search Engine)** is currently **PENDING APPROVAL** and has not been selected or implemented yet.

## 4. Four Engine Responsibilities

1. **E1 – Persistent Index Management Engine** (`engines/E1_Persistent_Index_Management/`)
   - **Owner:** Vaishnavi S Achari
   - **Responsibility:** Creates, stores, updates and maintains the search index.

2. **E2 – Web Communication Engine** (`engines/E2_Web_Communication/`)
   - **Owner:** Nivrutti Patil
   - **Responsibility:** Handles user requests, routing and responses.

3. **E3 – Multiprocess Search Engine** (`engines/E3_Multiprocess_Search/`)
   - **Owner:** Kempanna
   - **Responsibility:** Performs parallel searches and combines results.
   - **Implementation Language:** C++

4. **E4 – Search and Ranking Engine** (`engines/E4_Search_and_Ranking/`)
   - **Owner:** Bhagyashri Bhagwat
   - **Responsibility:** Searches indexed data and ranks results based on relevance.
   - **Implementation Language:** JavaScript

## 5. Project Folder Structure

```text
rental-house-pg-search-engine/
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── pages/
│       └── services/
├── backend/
│   └── src/
│       ├── config/
│       └── server/
├── engines/
│   ├── E1_Persistent_Index_Management/
│   │   ├── docs/
│   │   ├── src/
│   │   └── tests/
│   ├── E2_Web_Communication/
│   │   ├── controllers/
│   │   ├── docs/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── src/
│   │   └── tests/
│   ├── E3_Multiprocess_Search/
│   │   ├── docs/
│   │   ├── include/
│   │   ├── src/
│   │   └── tests/
│   └── E4_Search_and_Ranking/
│       ├── algorithms/
│       │   ├── ranking/
│       │   ├── search/
│       │   └── sorting/
│       ├── docs/
│       ├── src/
│       └── tests/
├── database/
│   ├── docs/
│   ├── schema/
│   └── seeds/
├── shared/
│   ├── constants/
│   ├── contracts/
│   └── docs/
├── tests/
│   └── integration/
├── docs/
├── .env.example
├── .gitignore
└── README.md
```

## 6. Environment Setup Instructions

### Prerequisites

1. **Node.js & npm:** Node.js (v18+ recommended; verified on v24.18.0) and npm.
2. **PostgreSQL:** Install PostgreSQL locally and ensure `psql` is available on `PATH`. Create a local database matching your `.env` values.
3. **C++ Compiler (for E3):** Install MinGW-w64 (`g++`) or Microsoft Visual C++ Build Tools (`cl`) on Windows and add it to `PATH`.
4. **Git:** For version control.

### Configuration Steps

1. Copy `.env.example` to `.env` in the project root:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Update `.env` with your local PostgreSQL credentials and desired ports (never commit `.env`).
3. Install dependencies for backend and frontend:
   ```powershell
   cd backend
   npm install
   cd ../frontend
   npm install
   ```
   *(On Windows PowerShell, if `npm.ps1` is blocked by execution policy, use `npm.cmd install`.)*

## 7. Commands to Start Frontend and Backend

### Start Backend (Express)

```powershell
cd backend
npm start
```

Verify the health-check endpoint at: `http://localhost:5000/health`

### Start Frontend (React)

```powershell
cd frontend
npm run dev
```

Open the local URL shown in the terminal (default: `http://localhost:5173`).
