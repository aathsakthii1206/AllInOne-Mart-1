# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## QuickKart AI assistant

The signed-in app includes a catalog assistant. It retrieves matching records from
the Firestore `items` collection and uses Gemini through a Firebase callable
function to answer questions. It does not read customer or order records.

To configure and deploy the assistant:

1. Select the Firebase project for this app with `firebase use <project-id>`.
2. Set the Gemini API key as a Firebase Functions secret:
   `firebase functions:secrets:set GEMINI_API_KEY`
3. Install the function dependencies if needed:
   `npm install --prefix functions`
4. Deploy the callable:
   `firebase deploy --only functions:askQuickKart`

The catalog must contain documents in the `items` collection. An admin can load
the sample catalog from the Manage Items tab. Run `npm run build` in the app
directory to build the frontend.
