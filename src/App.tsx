import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/auth/AuthContext";
import { ProtectedRoute } from "@/auth/ProtectedRoute";
import AppLayout from "@/layouts/AppLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ItemsList from "./pages/items/ItemsList";
import ItemForm from "./pages/items/ItemForm";
import ItemDetail from "./pages/items/ItemDetail";
import CupboardsList from "./pages/cupboards/CupboardsList";
import CupboardDetail from "./pages/cupboards/CupboardDetail";
import BorrowsList from "./pages/borrows/BorrowsList";
import NewBorrow from "./pages/borrows/NewBorrow";
import UsersList from "./pages/UsersList";
import AuditLog from "./pages/AuditLog";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Dashboard />} />
              <Route path="/items" element={<ItemsList />} />
              <Route path="/items/new" element={<ItemForm />} />
              <Route path="/items/:id" element={<ItemDetail />} />
              <Route path="/items/:id/edit" element={<ItemForm />} />
              <Route path="/cupboards" element={<CupboardsList />} />
              <Route path="/cupboards/:id" element={<CupboardDetail />} />
              <Route path="/borrows" element={<BorrowsList />} />
              <Route path="/borrows/new" element={<NewBorrow />} />
              <Route
                path="/users"
                element={
                  <ProtectedRoute role="Admin">
                    <UsersList />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/audit"
                element={
                  <ProtectedRoute role="Admin">
                    <AuditLog />
                  </ProtectedRoute>
                }
              />
            </Route>
            <Route path="/index" element={<Navigate to="/" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
