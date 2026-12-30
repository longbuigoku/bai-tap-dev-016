import ShoppingCart from './components/ShoppingCart';
import './App.css';

export default function App() {
  return (
    <main className="app">
      <header className="app-header">
        <h1>Tech Store Cart</h1>
        <p>Vite + React + Vitest component &amp; logic testing demo</p>
      </header>
      <ShoppingCart />
    </main>
  );
}
