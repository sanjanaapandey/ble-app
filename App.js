import './App.css';
import Layout from './components/Layout';
import { ToastContainer, toast } from 'react-toastify';
import { ThemeProvider } from 'next-themes'
function App() {
  return (
    <ThemeProvider attribute="class">
      <div className="App">
        <ToastContainer position="bottom-right"/>
        <Layout className="dark:text-[#62635a]"/>
      </div>
    </ThemeProvider>
  );
}

export default App;
