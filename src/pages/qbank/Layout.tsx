import React from 'react';
import { Outlet } from 'react-router-dom';

const QBankLayout: React.FC = () => {
  return (
    <div className="p-0">
      <Outlet />
    </div>
  );
};

export default QBankLayout;

