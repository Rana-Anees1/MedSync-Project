# MedSync – Frontend

React 18 + Vite user interface for MedSync (perioperative care continuity system).

```powershell
npm install
copy .env.example .env      # macOS/Linux: cp .env.example .env
npm run dev                 # http://localhost:5173
```

## Demo mode (works without the backend)

While the backend is not running, the app automatically switches to **demo mode**: it uses fictional
example data stored in your browser, so you can sign in and try every screen. A dark "Demo mode" badge
shows in the corner; its **Reset** button restores the original example data.

Demo accounts (password for all: `Demo@1234`): surgeon@medsync.demo, anaesthetist@medsync.demo,
nurse@medsync.demo, patient@medsync.demo, recovery@medsync.demo, admin@medsync.demo.

When the Express backend runs at `VITE_API_URL`, the app uses it instead. Set `VITE_DEMO_MODE=false`
in `.env` to turn demo mode off completely. The demo code lives in `src/services/demo/`.
