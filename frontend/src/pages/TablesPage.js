import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { 
  Users, 
  Plus, 
  Edit2, 
  Trash2,
  Check,
  X
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../components/ui/dialog';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const TablesPage = () => {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [newTable, setNewTable] = useState({ table_number: '', seats: 4 });
  const navigate = useNavigate();

  useEffect(() => {
    fetchTables();
  }, []);

  const fetchTables = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/tables`, { withCredentials: true });
      setTables(response.data);
    } catch (error) {
      console.error('Error fetching tables:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTable = async () => {
    try {
      await axios.post(
        `${API_URL}/api/tables`,
        { table_number: parseInt(newTable.table_number), seats: parseInt(newTable.seats) },
        { withCredentials: true }
      );
      setShowAddDialog(false);
      setNewTable({ table_number: '', seats: 4 });
      fetchTables();
    } catch (error) {
      console.error('Error adding table:', error);
      alert(error.response?.data?.detail || 'Error adding table');
    }
  };

  const handleUpdateTable = async () => {
    try {
      await axios.put(
        `${API_URL}/api/tables/${editingTable.id}`,
        { seats: parseInt(editingTable.seats) },
        { withCredentials: true }
      );
      setEditingTable(null);
      fetchTables();
    } catch (error) {
      console.error('Error updating table:', error);
    }
  };

  const handleDeleteTable = async (tableId) => {
    if (!window.confirm('Are you sure you want to delete this table?')) return;
    try {
      await axios.delete(`${API_URL}/api/tables/${tableId}`, { withCredentials: true });
      fetchTables();
    } catch (error) {
      console.error('Error deleting table:', error);
    }
  };

  const handleTableClick = (table) => {
    if (table.status === 'occupied' && table.current_order_id) {
      navigate(`/orders/${table.current_order_id}`);
    } else if (table.status === 'free') {
      navigate(`/orders/new?table=${table.id}`);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'free':
        return 'bg-[#16A34A]/10 border-[#16A34A]/30 hover:border-[#16A34A]';
      case 'occupied':
        return 'bg-[#2563EB]/10 border-[#2563EB]/30 hover:border-[#2563EB]';
      case 'reserved':
        return 'bg-[#F59E0B]/10 border-[#F59E0B]/30 hover:border-[#F59E0B]';
      default:
        return 'bg-[#F8FAFC] border-[#E5E7EB]';
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'free':
        return <span className="px-2 py-1 rounded-full text-xs font-medium bg-[#16A34A]/10 text-[#16A34A]">Free</span>;
      case 'occupied':
        return <span className="px-2 py-1 rounded-full text-xs font-medium bg-[#2563EB]/10 text-[#2563EB]">Occupied</span>;
      case 'reserved':
        return <span className="px-2 py-1 rounded-full text-xs font-medium bg-[#F59E0B]/10 text-[#F59E0B]">Reserved</span>;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#2563EB]"></div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8" data-testid="tables-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-semibold text-[#0F172A] font-['Outfit']">Floor View</h1>
          <p className="text-[#475569] mt-1">Select a table to start or view an order</p>
        </div>
        <Button
          onClick={() => setShowAddDialog(true)}
          className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
          data-testid="add-table-btn"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Table
        </Button>
      </div>

      {/* Tables Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {tables.map((table, index) => (
          <motion.div
            key={table.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
          >
            <Card
              className={`cursor-pointer border-2 transition-all duration-200 ${getStatusColor(table.status)}`}
              onClick={() => handleTableClick(table)}
              data-testid={`table-card-${table.table_number}`}
            >
              <CardContent className="p-4 text-center">
                <div className="aspect-square flex flex-col items-center justify-center">
                  <div className="w-12 h-12 rounded-xl bg-white shadow-sm flex items-center justify-center mb-3">
                    <Users className="w-6 h-6 text-[#475569]" />
                  </div>
                  <p className="text-lg font-semibold text-[#0F172A] font-['Outfit']">
                    Table {table.table_number}
                  </p>
                  <p className="text-sm text-[#475569] mb-2">{table.seats} seats</p>
                  {getStatusBadge(table.status)}
                </div>
                
                {/* Edit/Delete buttons (shown on hover) */}
                <div className="flex justify-center gap-2 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingTable(table);
                    }}
                    className="p-2 rounded-lg hover:bg-white/50 text-[#475569] hover:text-[#2563EB]"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteTable(table.id);
                    }}
                    className="p-2 rounded-lg hover:bg-white/50 text-[#475569] hover:text-[#DC2626]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Legend */}
      <div className="mt-8 flex flex-wrap gap-6 justify-center">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-[#16A34A]/20 border border-[#16A34A]/30"></div>
          <span className="text-sm text-[#475569]">Free</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-[#2563EB]/20 border border-[#2563EB]/30"></div>
          <span className="text-sm text-[#475569]">Occupied</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-[#F59E0B]/20 border border-[#F59E0B]/30"></div>
          <span className="text-sm text-[#475569]">Reserved</span>
        </div>
      </div>

      {/* Add Table Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle className="font-['Outfit']">Add New Table</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Table Number</Label>
              <Input
                type="number"
                value={newTable.table_number}
                onChange={(e) => setNewTable({ ...newTable, table_number: e.target.value })}
                placeholder="Enter table number"
                data-testid="new-table-number-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Number of Seats</Label>
              <Input
                type="number"
                value={newTable.seats}
                onChange={(e) => setNewTable({ ...newTable, seats: e.target.value })}
                placeholder="Enter number of seats"
                data-testid="new-table-seats-input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
            <Button 
              onClick={handleAddTable}
              className="bg-[#2563EB] hover:bg-[#1D4ED8]"
              data-testid="confirm-add-table-btn"
            >
              Add Table
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Table Dialog */}
      <Dialog open={!!editingTable} onOpenChange={() => setEditingTable(null)}>
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle className="font-['Outfit']">Edit Table {editingTable?.table_number}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Number of Seats</Label>
              <Input
                type="number"
                value={editingTable?.seats || ''}
                onChange={(e) => setEditingTable({ ...editingTable, seats: e.target.value })}
                placeholder="Enter number of seats"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingTable(null)}>Cancel</Button>
            <Button 
              onClick={handleUpdateTable}
              className="bg-[#2563EB] hover:bg-[#1D4ED8]"
            >
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TablesPage;
