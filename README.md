# Orato Web

Web interface built with React and Vite for the Orato system - an AI-powered conversation practice platform.

## 📋 Prerequisites

- Node.js 18+ 
- npm or yarn
- **orato-api backend running** (required)

## 🚀 Running the Project Locally

### 1. Clone the repository

```bash
git clone <repository-url>
cd orato/orato-web
```

### 2. Install dependencies

```bash
npm install
```

or using yarn:

```bash
yarn install
```

### 3. Configure API URL

Create a `.env` file in the project root (if needed) or ensure the application is pointing to the correct API. By default, the API should be running at `http://localhost:8080`.

Example `.env`:
```env
VITE_API_URL=http://localhost:8080
```

### 4. Run the project in development mode

```bash
npm run dev
```

or using yarn:

```bash
yarn dev
```

### 5. Access the application

Open your browser and navigate to:
- **Local URL:** http://localhost:5173

## 🏗️ Production Build

To generate optimized files for production:

```bash
npm run build
```

Files will be generated in the `dist/` folder

### Preview production build

To test the production build locally:

```bash
npm run preview
```

## 🧹 Linting

To check for code issues:

```bash
npm run lint
```

## 🛠️ Technologies Used

- **React 19.2.0** - UI library
- **Vite 7.2.4** - Build tool and dev server
- **React Router DOM 7.11.0** - Routing
- **Axios 1.13.2** - HTTP client
- **Lucide React** - Icons
- **ESLint** - Code linting

## 📚 Project Structure

```
src/
├── assets/           # Images and static resources
├── components/       # Reusable components
│   └── ProtectedRoute.jsx
├── context/          # React contexts (e.g., AuthContext)
│   └── AuthContext.jsx
├── pages/            # Application pages
│   ├── Login.jsx
│   ├── Register.jsx
│   └── Onboarding.jsx
├── App.jsx           # Main component
├── App.css           # App styles
├── main.jsx          # Application entry point
└── index.css         # Global styles
```

## 🔐 Authentication

The application has an authentication system with:

- **Login** - `/login`
- **Register** - `/register`
- **Onboarding** - `/onboarding` (after registration)

The `AuthContext` manages authentication state and stores the JWT token in localStorage.

## 🧭 Routes

- `/` - Home page (conversation practice)
- `/login` - Login page
- `/register` - Registration page
- `/onboarding` - Onboarding page for new users

Protected routes use the `ProtectedRoute` component to verify authentication.

## 🎨 Customization

Styles can be customized in:
- `src/index.css` - Global styles
- `src/App.css` - App component styles
- CSS modules in individual components

## ⚙️ Vite Configuration

Vite configuration is in `vite.config.js`. Adjust as needed to:
- Configure API proxy
- Add plugins
- Configure build

## 🔧 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Generate production build
- `npm run preview` - Preview production build
- `npm run lint` - Run linting checks

## 🐛 Troubleshooting

**API connection error:**
- Make sure the API (orato-api) is running at http://localhost:8080
- Check if the API URL is configured correctly
- Ensure Docker is running for the backend

**Port 5173 already in use:**
- Vite will automatically try to use another port
- Or specify a custom port in `vite.config.js`

**Dependency errors:**
- Delete the `node_modules` folder and `package-lock.json` file
- Run `npm install` again

## 📦 Deployment

To deploy the application:

1. Run `npm run build`
2. Upload the `dist/` folder to your server/hosting
3. Configure the server to serve `index.html` for all routes (SPA)

Example Nginx configuration:
```nginx
location / {
  try_files $uri $uri/ /index.html;
}
```

## 🔗 Backend Integration

This frontend application requires the **orato-api** backend to be running. Make sure to:

1. Follow the setup instructions in [orato-api/README.md](../orato-api/README.md)
2. Ensure Docker is running for the backend
3. Verify the backend is accessible at http://localhost:8080 before starting the frontend
