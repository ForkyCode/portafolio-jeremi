import React from 'react';
import JcOs from './jcos/JcOs.jsx';
import { LangProvider } from './jcos/LangContext.jsx';

const App = () => (
  <LangProvider>
    <JcOs />
  </LangProvider>
);

export default App;
