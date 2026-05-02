import { GameUI } from './src/ui/GameUI';

window.addEventListener('DOMContentLoaded', () => {
  try {
    new GameUI();
    console.log('Connect-Link game initialized successfully!');
  } catch (error) {
    console.error('Failed to initialize game:', error);
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: #ff4444;
      color: white;
      padding: 20px;
      border-radius: 8px;
      font-family: Arial, sans-serif;
      font-size: 18px;
      text-align: center;
      z-index: 9999;
    `;
    errorDiv.textContent = `Failed to load game: ${error}`;
    document.body.appendChild(errorDiv);
  }
});
