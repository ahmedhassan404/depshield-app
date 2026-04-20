# DepShield

## Setup

1. **Install Dependencies**:
   ```bash
   # In the root directory
   cd backend && npm install
   cd ../frontend && npm install
   ```

2. **Environment Configuration**:
   - Copy `backend/.env.example` to `backend/.env`.
   - Update `MONGODB_URI` and other variables in `backend/.env` as needed.

## How to Run

### Automatic (Windows)
Run the provided batch file in the root directory:
```bash
.\start_app.bat
```

### Manual
1. **Start Backend**:
   ```bash
   cd backend
   npm run dev
   ```

2. **Start Frontend**:
   ```bash
   cd frontend
   npm run dev
   ```