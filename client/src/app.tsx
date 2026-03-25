import React from 'react';
import { Route, Routes } from 'react-router-dom';

import Layout from './components/Layout';
import NotFound from './pages/NotFound/NotFound';
import HomePage from './pages/HomePage/HomePage';
import BatchManagementPage from './pages/BatchManagementPage/BatchManagementPage';
import BatchDetailPage from './pages/BatchDetailPage/BatchDetailPage';
import MobileCheckPage from './pages/MobileCheckPage/MobileCheckPage';
import CheckRecordListPage from './pages/CheckRecordListPage/CheckRecordListPage';
import CheckTaskListPage from './pages/CheckTaskListPage/CheckTaskListPage';
import CargoItemListPage from './pages/CargoItemListPage/CargoItemListPage';
import CargoItemDetailPage from './pages/CargoItemDetailPage/CargoItemDetailPage';

const RoutesComponent = () => {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* 首页工作台 */}
        <Route index element={<HomePage />} />
        
        {/* 批次管理页 */}
        <Route path="batches" element={<BatchManagementPage />} />
        
        {/* 批次详情页 */}
        <Route path="batches/:id" element={<BatchDetailPage />} />
        
        {/* 移动端盘点作业页 */}
        <Route path="mobile/check" element={<MobileCheckPage />} />
        
        {/* 盘点任务页 */}
        <Route path="check-tasks" element={<CheckTaskListPage />} />
        
        {/* 盘点明细记录页 */}
        <Route path="check-records" element={<CheckRecordListPage />} />
        
        {/* 货物明细页 */}
        <Route path="cargo-items" element={<CargoItemListPage />} />
        <Route path="cargo-items/:id" element={<CargoItemDetailPage />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default RoutesComponent;
