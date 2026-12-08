import { Route, Routes } from "react-router-dom"
import Layout from "@/components/Layout"
import FarmsPage from "@/pages/FarmsPage"
import NotFoundPage from "@/pages/NotFoundPage"

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<FarmsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}