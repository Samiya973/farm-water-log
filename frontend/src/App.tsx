import { Route, Routes } from "react-router-dom"
import Layout from "@/components/Layout"
import FarmsPage from "@/pages/FarmsPage"
import NotFoundPage from "@/pages/NotFoundPage"
import FarmDetailPage from "@/pages/FarmDetailPage"
import AddReadingsPage from "@/pages/AddReadingsPage"
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<FarmsPage />} />
        <Route path="/farms/:id" element={<FarmDetailPage />} />
        <Route path="/farms/:id/readings/new" element={<AddReadingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}