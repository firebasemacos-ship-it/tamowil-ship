'use client';

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import * as db from '@/services/mockData';
import * as partnerDb from '@/services/partnerService';
import * as tripsDb from '@/services/tripsService';
import { supabase } from '@/services/supabaseClient';

const AppContext = createContext();

export function AppProvider({ children }) {
  const [theme, setTheme] = useState('dark');
  const [lang, setLang] = useState('ar');

  // Auth State
  const [currentUser, setCurrentUser] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [branches, setBranches] = useState([]);
  const [activeBranchFilter, setActiveBranchFilter] = useState('MAIN');

  // Restore Auth Session & Purge Legacy Trial Storage Keys
  useEffect(() => {
    localStorage.removeItem('vanex_current_user');
    localStorage.removeItem('vanex_admin_data');
    localStorage.removeItem('vanex_admin_password');
    localStorage.removeItem('vanex_branches_meta_v1');
    localStorage.removeItem('vanex_admin_users');

    const savedUser = localStorage.getItem('vanex_current_user_prod_v1');
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      setCurrentUser(parsed);
      if (parsed.branchId && parsed.branchId !== 'MAIN') {
        setActiveBranchFilter(parsed.branchId);
      }
    }
  }, []);

  const getAdminData = () => {
    const savedAdmin = localStorage.getItem('vanex_admin_data_prod_v1');
    if (savedAdmin) return JSON.parse(savedAdmin);

    return {
      id: 'admin',
      name: 'المدير العام',
      phone: 'admin@tamowil.ly',
      password: '0920064400',
      role: 'super_admin',
      branchId: 'MAIN',
      permissions: ['all']
    };
  };

  const login = async (phone, password) => {
    const [emps, branchList] = await Promise.all([
      db.getEmployees(),
      db.getBranches()
    ]);
    const adminData = getAdminData();
    const cleanInputUser = String(phone || '').trim().toLowerCase();
    const cleanAdminUser = String(adminData.phone || '').trim().toLowerCase();
    
    if (cleanInputUser === cleanAdminUser && String(password || '') === String(adminData.password || '')) {
      const superUser = { ...adminData, role: 'super_admin', branchId: 'MAIN' };
      setCurrentUser(superUser);
      setActiveBranchFilter('MAIN');
      localStorage.setItem('vanex_current_user_prod_v1', JSON.stringify(superUser));
      return { success: true };
    }

    // Check Branch Admin credentials
    const matchedBranch = (branchList || []).find(
      b => String(b.adminPhone || '').trim().toLowerCase() === cleanInputUser && String(b.adminPassword || '') === String(password || '')
    );
    if (matchedBranch) {
      if (matchedBranch.active === false) {
        return { success: false, message: 'هذا الفرع موقوف حالياً، يرجى مراجعة الإدارة العامة' };
      }
      const branchAdminUser = {
        id: `branch_admin_${matchedBranch.id}`,
        name: matchedBranch.adminName || `مدير ${matchedBranch.name}`,
        phone: matchedBranch.adminPhone,
        role: 'branch_admin',
        branchId: matchedBranch.id,
        branchName: matchedBranch.name,
        city: matchedBranch.city,
        permissions: (matchedBranch.permissions || ['overview', 'shipments', 'wallet', 'drivers', 'merchants', 'tickets', 'reports', 'safes', 'employees', 'logs']).filter(p => p !== 'branches')
      };
      setCurrentUser(branchAdminUser);
      setActiveBranchFilter(matchedBranch.id);
      localStorage.setItem('vanex_current_user_prod_v1', JSON.stringify(branchAdminUser));
      return { success: true };
    }

    const emp = emps.find(e => String(e.phone || '').trim().toLowerCase() === cleanInputUser && String(e.password || '') === String(password || ''));
    if (emp) {
      if (emp.isActive === false) {
        return { success: false, message: 'هذا الحساب موقوف، يرجى مراجعة إدارة النظام' };
      }
      const empUser = { ...emp, branchId: emp.branchId || 'MAIN' };
      setCurrentUser(empUser);
      setActiveBranchFilter(empUser.branchId);
      localStorage.setItem('vanex_current_user_prod_v1', JSON.stringify(empUser));
      return { success: true };
    }
    return { success: false, message: 'بيانات الدخول غير صحيحة' };
  };

  const updateAdminData = (newData) => {
    const currentAdmin = getAdminData();
    const updated = { ...currentAdmin, ...newData };
    localStorage.setItem('vanex_admin_data_prod_v1', JSON.stringify(updated));
    
    if (currentUser?.id === 'admin') {
      setCurrentUser(updated);
      localStorage.setItem('vanex_current_user_prod_v1', JSON.stringify(updated));
    }
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('vanex_current_user_prod_v1');
  };

  // Date Filter State
  const [dateFilter, setDateFilter] = useState('all');
  const [customDateRange, setCustomDateRange] = useState({ start: '', end: '' });

  // Real-time Data states
  const [shipmentsList, setShipmentsList] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [payoutRequests, setPayoutRequests] = useState([]);
  const [transactionLog, setTransactionLog] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [driverSettlements, setDriverSettlements] = useState([]);
  const [cityPricing, setCityPricing] = useState([]);
  const [branchPricingOverrides, setBranchPricingOverrides] = useState({});
  const [interBranchSettlements, setInterBranchSettlements] = useState([]);
  const [tripTransportFees, setTripTransportFees] = useState({});
  const [expenses, setExpenses] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [dashboardStats, setDashboardStats] = useState({
    total: 0, delivered: 0, progress: 0, warehouse: 0, registered: 0, returned: 0,
    totalCodCollected: 0, totalRevenue: 0, pendingPayouts: 0,
    totalMerchantBalance: 0, activeDrivers: 0,
    dailyRevenue: [0, 0, 0, 0, 0, 0, 0],
    pendingPayoutsCount: 0
  });

  const [loading, setLoading] = useState(true);

  // Load saved configurations from localStorage if available (client-side only)
  useEffect(() => {
    const savedTheme = localStorage.getItem('admin_theme') || 'dark';
    const savedLang = localStorage.getItem('admin_lang') || 'ar';
    setTheme(savedTheme);
    setLang(savedLang);
  }, []);

  // Update HTML attributes whenever theme/lang state changes
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    document.documentElement.setAttribute('lang', lang);
  }, [theme, lang]);

  const [safes, setSafes] = useState([]);
  const [safeTransactions, setSafeTransactions] = useState([]);
  const [coreTrips, setCoreTrips] = useState([]);
  const [partnersBundle, setPartnersBundle] = useState({
    partners: [],
    trips: [],
    shipments: [],
    logs: [],
    custodies: [],
    settlements: []
  });

  const isFetchingRef = useRef(false);
  const realtimeTimerRef = useRef(null);

  // Load all Supabase data
  const refreshAllData = async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    try {
      const [
        branchesData,
        shipmentsData,
        merchantsData,
        payoutsData,
        txLogData,
        driversData,
        settlementsData,
        pricingData,
        branchPricingData,
        interBranchSettlementsData,
        tripTransportFeesData,
        expensesData,
        ticketsData,
        statsData,
        employeesData,
        safesData,
        safeTxsData,
        partnersData,
        coreTripsData
      ] = await Promise.all([
        db.getBranches(),
        db.getShipments(),
        db.getUsers(),
        db.getPayoutRequests(),
        db.getTransactionLog(),
        db.getDrivers(),
        db.getDriverSettlements(),
        db.getCityPricing(),
        db.getBranchPricingOverrides(),
        db.getInterBranchSettlements(),
        db.getTripTransportFees(),
        db.getExpenses(),
        db.getTickets(),
        db.getDashboardStats(),
        db.getEmployees(),
        db.getSafes(),
        db.getSafeTransactions(),
        partnerDb.getPartnersBundle(true),
        tripsDb.getCoreTrips()
      ]);

      setBranches(branchesData);
      setShipmentsList(shipmentsData);
      setMerchants(merchantsData);
      setPayoutRequests(payoutsData);
      setTransactionLog(txLogData);
      setDrivers(driversData);
      setDriverSettlements(settlementsData);
      setCityPricing(pricingData);
      setBranchPricingOverrides(branchPricingData || {});
      setInterBranchSettlements(Array.isArray(interBranchSettlementsData) ? interBranchSettlementsData : []);
      setTripTransportFees(tripTransportFeesData || {});
      setExpenses(Array.isArray(expensesData) ? expensesData : []);
      setTickets(ticketsData);
      setDashboardStats(statsData);
      setEmployees(employeesData);
      setSafes(safesData);
      setSafeTransactions(safeTxsData);
      if (partnersData) setPartnersBundle(partnersData);
      if (Array.isArray(coreTripsData)) setCoreTrips(coreTripsData);
    } catch (e) {
      console.error('Error refreshing data from Supabase:', e);
    } finally {
      isFetchingRef.current = false;
      setLoading(false);
    }
  };

  // Targeted refresh: fetches ONLY the requested domains instead of all 15 tables
  const refreshScopes = async (scopes = []) => {
    if (!Array.isArray(scopes) || scopes.length === 0) return;
    const tasks = [];
    const set = new Set(scopes);
    if (set.has('branches')) tasks.push(db.getBranches().then(setBranches));
    if (set.has('shipments')) tasks.push(db.getShipments().then(setShipmentsList));
    if (set.has('merchants')) tasks.push(db.getUsers().then(setMerchants));
    if (set.has('payouts')) tasks.push(db.getPayoutRequests().then(setPayoutRequests));
    if (set.has('txLog')) tasks.push(db.getTransactionLog().then(setTransactionLog));
    if (set.has('drivers')) tasks.push(db.getDrivers().then(setDrivers));
    if (set.has('settlements')) tasks.push(db.getDriverSettlements().then(setDriverSettlements));
    if (set.has('pricing')) {
      tasks.push(db.getCityPricing().then(setCityPricing));
      tasks.push(db.getBranchPricingOverrides().then((d) => setBranchPricingOverrides(d || {})));
    }
    if (set.has('branches')) {
      tasks.push(db.getInterBranchSettlements().then((d) => setInterBranchSettlements(Array.isArray(d) ? d : [])));
      tasks.push(db.getTripTransportFees().then((d) => setTripTransportFees(d || {})));
      tasks.push(db.getExpenses().then((d) => setExpenses(Array.isArray(d) ? d : [])));
    }
    if (set.has('expenses')) {
      tasks.push(db.getExpenses().then((d) => setExpenses(Array.isArray(d) ? d : [])));
    }
    if (set.has('tickets')) tasks.push(db.getTickets().then(setTickets));
    if (set.has('stats')) tasks.push(db.getDashboardStats().then(setDashboardStats));
    if (set.has('employees')) tasks.push(db.getEmployees().then(setEmployees));
    if (set.has('safes')) {
      tasks.push(db.getSafes().then(setSafes));
      tasks.push(db.getSafeTransactions().then(setSafeTransactions));
    }
    if (set.has('partners')) {
      tasks.push(partnerDb.getPartnersBundle(true).then(d => { if (d) setPartnersBundle(d); }));
    }
    if (set.has('coreTrips')) {
      tasks.push(tripsDb.getCoreTrips().then(d => { if (Array.isArray(d)) setCoreTrips(d); }));
    }
    await Promise.allSettled(tasks);
  };

  useEffect(() => {
    refreshAllData();
    const safetyTimer = setTimeout(() => setLoading(false), 1500);

    // Debounced realtime sync (prevents request storms when multiple rows change)
    const scheduleSoftRefresh = (scopes) => {
      if (realtimeTimerRef.current) clearTimeout(realtimeTimerRef.current);
      realtimeTimerRef.current = setTimeout(async () => {
        if (isFetchingRef.current) return;
        isFetchingRef.current = true;
        try {
          if (scopes && scopes.length > 0) {
            await refreshScopes(scopes);
          } else {
            await refreshScopes(['shipments', 'merchants', 'drivers', 'safes', 'txLog', 'payouts', 'coreTrips', 'partners']);
          }
        } catch (e) {
          console.error('Error refreshing realtime data:', e);
        } finally {
          isFetchingRef.current = false;
        }
      }, 450);
    };

    const channel = supabase.channel('schema-db-changes')
      .on('postgres_changes', { event: '*', schema: 'public' }, (payload) => {
        const tbl = payload?.table || '';
        if (tbl === 'shipments' || tbl === 'shipment_history') scheduleSoftRefresh(['shipments', 'coreTrips']);
        else if (tbl === 'merchants') scheduleSoftRefresh(['merchants']);
        else if (tbl === 'drivers' || tbl === 'driver_settlements') scheduleSoftRefresh(['drivers', 'settlements']);
        else if (tbl === 'safes' || tbl === 'safe_transactions' || tbl === 'transactions') scheduleSoftRefresh(['safes', 'txLog']);
        else if (tbl === 'payout_requests') scheduleSoftRefresh(['payouts', 'merchants']);
        else if (tbl === 'core_trips') scheduleSoftRefresh(['coreTrips', 'shipments']);
        else if (tbl.startsWith('partner_')) scheduleSoftRefresh(['partners']);
        else scheduleSoftRefresh();
      })
      .subscribe();

    // Gentle 30-second fallback polling ONLY when the tab is visible (replaces heavy 1s polling)
    const pollInterval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        scheduleSoftRefresh();
      }
    }, 30000);

    return () => {
      if (realtimeTimerRef.current) clearTimeout(realtimeTimerRef.current);
      supabase.removeChannel(channel);
      clearInterval(pollInterval);
    };
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('admin_theme', newTheme);
  };

  const toggleLang = () => {
    const newLang = lang === 'ar' ? 'en' : 'ar';
    setLang(newLang);
    localStorage.setItem('admin_lang', newLang);
  };

  // Wrapper actions: calls Supabase then runs a TARGETED refresh instead of refetching all 15 tables
  const wrapAction = (actionFn, scopes = ['shipments', 'merchants', 'drivers', 'safes', 'txLog', 'payouts', 'settlements', 'pricing', 'tickets', 'stats', 'employees', 'branches', 'partners', 'coreTrips']) => async (...args) => {
    try {
      const actionResult = await actionFn(...args);
      await refreshScopes(scopes);
      return actionResult;
    } catch (e) {
      console.error('Error executing action:', e);
      throw e;
    }
  };

  // Optimistic Shipment Status Update (0ms UI reflection + rollback on error)
  const optimisticUpdateShipmentStatus = async (trackingNumber, newStatus, location, detailsAr, detailsEn) => {
    const prevList = shipmentsList;
    setShipmentsList((curr) =>
      curr.map((s) => (s.trackingNumber === trackingNumber ? { ...s, status: newStatus } : s))
    );
    try {
      const res = await db.updateShipmentStatus(trackingNumber, newStatus, location, detailsAr, detailsEn);
      if (newStatus === 'Delivered' || newStatus === 'تم التسليم') {
        await refreshScopes(['shipments', 'merchants', 'drivers', 'safes', 'txLog']);
      } else {
        await refreshScopes(['shipments']);
      }
      return res;
    } catch (e) {
      setShipmentsList(prevList);
      console.error('optimisticUpdateShipmentStatus error:', e);
      throw e;
    }
  };

  // Fast Bulk Status Update (0ms local update, parallel chunks, ONE targeted refresh)
  const bulkUpdateShipmentStatuses = async (trackingNumbers = [], newStatus, location, detailsAr, detailsEn) => {
    const targets = [...new Set(trackingNumbers.filter(Boolean))];
    if (targets.length === 0 || !newStatus) return { updatedCount: 0 };
    const prevList = shipmentsList;
    const targetSet = new Set(targets);
    setShipmentsList((curr) =>
      curr.map((s) => (targetSet.has(s.trackingNumber) ? { ...s, status: newStatus } : s))
    );
    let updatedCount = 0;
    const chunkSize = 5;
    try {
      for (let i = 0; i < targets.length; i += chunkSize) {
        const chunk = targets.slice(i, i + chunkSize);
        const results = await Promise.allSettled(
          chunk.map((trk) => db.updateShipmentStatus(trk, newStatus, location, detailsAr, detailsEn))
        );
        updatedCount += results.filter((r) => r.status === 'fulfilled').length;
      }
      if (newStatus === 'Delivered' || newStatus === 'تم التسليم') {
        await refreshScopes(['shipments', 'merchants', 'drivers', 'safes', 'txLog']);
      } else {
        await refreshScopes(['shipments']);
      }
      return { updatedCount };
    } catch (e) {
      setShipmentsList(prevList);
      console.error('bulkUpdateShipmentStatuses error:', e);
      throw e;
    }
  };

  const optimisticEditShipment = async (trackingNumber, updatedData) => {
    const prevList = shipmentsList;
    setShipmentsList((curr) =>
      curr.map((s) => (s.trackingNumber === trackingNumber ? { ...s, ...updatedData } : s))
    );
    try {
      const res = await db.editShipment(trackingNumber, updatedData);
      await refreshScopes(['shipments', 'merchants', 'drivers']);
      return res;
    } catch (e) {
      setShipmentsList(prevList);
      throw e;
    }
  };

  const optimisticDeleteShipment = async (trackingNumber) => {
    const prevList = shipmentsList;
    setShipmentsList((curr) => curr.filter((s) => s.trackingNumber !== trackingNumber));
    try {
      const res = await db.deleteShipment(trackingNumber);
      await refreshScopes(['shipments', 'coreTrips']);
      return res;
    } catch (e) {
      setShipmentsList(prevList);
      throw e;
    }
  };

  const optimisticRecordWaybillPrinted = async (trackingNumber) => {
    setShipmentsList((curr) =>
      curr.map((s) => (s.trackingNumber === trackingNumber ? { ...s, status: 'Printed' } : s))
    );
    try {
      await db.recordWaybillPrinted(trackingNumber);
    } catch (e) {
      console.error('recordWaybillPrinted error:', e);
    }
  };

  const optimisticToggleMerchantVerification = async (id) => {
    const prev = merchants;
    setMerchants((curr) => curr.map((m) => (m.id === id ? { ...m, verified: !m.verified } : m)));
    try {
      const res = await db.toggleUserVerification(id);
      await refreshScopes(['merchants']);
      return res;
    } catch (e) {
      setMerchants(prev);
      throw e;
    }
  };

  const optimisticUpdateCoreTripStatus = async (tripId, newStatus) => {
    const prev = coreTrips;
    setCoreTrips((curr) => curr.map((t) => (t.id === tripId ? { ...t, status: newStatus } : t)));
    try {
      const res = await tripsDb.updateCoreTripStatus(tripId, newStatus);
      await refreshScopes(['coreTrips']);
      return res;
    } catch (e) {
      setCoreTrips(prev);
      throw e;
    }
  };

  const isWithinFilter = (dateStr) => {
    if (dateFilter === 'all') return true;
    if (!dateStr) return false;
    
    // In JavaScript, new Date("YYYY-MM-DD") might parse as UTC. 
    // It's safer to just compare parts or allow Date to handle it.
    const d = new Date(dateStr);
    const now = new Date();
    
    if (dateFilter === 'today') {
      return d.toDateString() === now.toDateString();
    }
    if (dateFilter === 'week') {
      const firstDay = new Date(now.setDate(now.getDate() - now.getDay()));
      firstDay.setHours(0,0,0,0);
      return d >= firstDay;
    }
    if (dateFilter === 'month') {
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }
    if (dateFilter === 'year') {
      return d.getFullYear() === now.getFullYear();
    }
    if (dateFilter === 'custom') {
      if (customDateRange.start) {
        const startD = new Date(customDateRange.start);
        startD.setHours(0,0,0,0);
        if (d < startD) return false;
      }
      if (customDateRange.end) {
        const endD = new Date(customDateRange.end);
        endD.setHours(23, 59, 59, 999);
        if (d > endD) return false;
      }
      return true;
    }
    return true;
  };

  // Determine effective isolated branch scope:
  // - Branch Admin / Branch Employee -> strictly locked to their branchId
  // - Super Admin -> defaults to 'MAIN' (HQ isolated from branches), or whichever branch they are currently previewing
  const isSuperAdmin = currentUser?.id === 'admin' || currentUser?.role === 'super_admin';
  const effectiveBranchId = isSuperAdmin
    ? (activeBranchFilter || 'MAIN')
    : (currentUser?.branchId || 'MAIN');

  const activeBranchObj = branches.find(b => b.id === effectiveBranchId) || null;

  const matchesActiveBranch = (itemBranchId) => {
    const bId = itemBranchId || 'MAIN';
    return bId === effectiveBranchId;
  };

  const scopedShipments = shipmentsList.filter(s => matchesActiveBranch(s.branchId));
  const scopedMerchants = merchants.filter(m => matchesActiveBranch(m.branchId));
  const scopedDrivers = drivers.filter(d => matchesActiveBranch(d.branchId));
  const scopedPayouts = payoutRequests.filter(p => matchesActiveBranch(p.branchId));
  const scopedTxLog = transactionLog.filter(tx => matchesActiveBranch(tx.branchId));
  const scopedSettlements = driverSettlements.filter(s => matchesActiveBranch(s.branchId));
  const scopedSafes = safes.filter(s => matchesActiveBranch(s.branchId));
  const scopedSafeIds = new Set(scopedSafes.map(s => s.id));
  const scopedSafeTransactions = safeTransactions.filter(tx => scopedSafeIds.has(tx.safeId));
  const scopedEmployees = employees.filter(e => matchesActiveBranch(e.branchId));
  const scopedTickets = tickets.filter(t => matchesActiveBranch(t.branchId));
  const scopedExpenses = expenses.filter(e => matchesActiveBranch(e.branchId));
  const scopedCoreTrips = coreTrips.filter(t => matchesActiveBranch(t.sourceBranchId) || (effectiveBranchId !== 'MAIN' && t.branchId === effectiveBranchId));

  // Per-branch delivery pricing with HQ fallback for cities not overridden by the branch
  const scopedCityPricing = (() => {
    const hqList = (cityPricing || []).map(c => ({
      ...c,
      city: String(c.city || '').trim(),
      isOverride: false,
      isFallback: false,
    }));
    if (!effectiveBranchId || effectiveBranchId === 'MAIN') {
      return hqList;
    }
    const overrides = Array.isArray(branchPricingOverrides?.[effectiveBranchId])
      ? branchPricingOverrides[effectiveBranchId]
      : [];
    const overrideMap = new Map();
    overrides.forEach((o) => {
      const k = String(o.city || '').trim();
      if (k) overrideMap.set(k, { ...o, city: k, isOverride: true, isFallback: false });
    });
    const merged = [];
    const seen = new Set();
    for (const hqCity of hqList) {
      seen.add(hqCity.city);
      if (overrideMap.has(hqCity.city)) {
        merged.push(overrideMap.get(hqCity.city));
      } else {
        merged.push({ ...hqCity, isOverride: false, isFallback: true });
      }
    }
    for (const [k, ov] of overrideMap.entries()) {
      if (!seen.has(k)) merged.push(ov);
    }
    return merged;
  })();

  // Scoped Cooperating Entities (Standalone Module, Branch-Aware)
  const scopedCoopPartners = (partnersBundle.partners || []).filter(p => matchesActiveBranch(p.branchId));
  const scopedCoopPartnerIds = new Set(scopedCoopPartners.map(p => p.id));
  const scopedCoopTrips = (partnersBundle.trips || []).filter(t => scopedCoopPartnerIds.has(t.partnerId) || matchesActiveBranch(t.branchId));
  const scopedCoopShipments = (partnersBundle.shipments || []).filter(s => scopedCoopPartnerIds.has(s.partnerId) || matchesActiveBranch(s.branchId));
  const scopedCoopLogs = (partnersBundle.logs || []).filter(l => scopedCoopPartnerIds.has(l.partnerId));
  const scopedCoopCustodies = (partnersBundle.custodies || []).filter(c => scopedCoopPartnerIds.has(c.partnerId));
  const scopedCoopSettlements = (partnersBundle.settlements || []).filter(st => scopedCoopPartnerIds.has(st.partnerId));

  const filteredShipments = scopedShipments.filter(s => isWithinFilter(s.created_at || s.createdAt || s.date));
  const filteredPayouts = scopedPayouts.filter(p => isWithinFilter(p.requested_at || p.requestedAt || p.date));
  const filteredTxLog = scopedTxLog.filter(tx => isWithinFilter(tx.date || tx.created_at));
  const filteredSettlements = scopedSettlements.filter(s => isWithinFilter(s.date || s.created_at));
  const filteredTickets = scopedTickets.filter(t => isWithinFilter(t.created_at || t.createdAt || t.date));
  const filteredExpenses = scopedExpenses.filter(e => isWithinFilter(e.date || e.created_at));

  // Compute stats dynamically based on scoped & filtered data
  const deliveredShipments = filteredShipments.filter(s => s.status === 'Delivered' || s.status === 'تم التسليم' || s.status === 'تم التوصيل');
  // Branch trip shipments count FULL fees (delivery + COD) as company profit; driver shipments count COD fee only
  const netCompanyProfitsVal = deliveredShipments.reduce((sum, s) => sum + db.computeShipmentFinancials(s).officeCodRevenue, 0);
  const totalExpensesVal = filteredExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  // Scoped 7-day daily revenue
  const nowDate = new Date();
  const scopedDailyRevenue = [0, 0, 0, 0, 0, 0, 0];
  deliveredShipments.forEach(s => {
    const sDate = s.createdAt ? new Date(s.createdAt) : nowDate;
    const diffDays = Math.floor((nowDate - sDate) / (1000 * 60 * 60 * 24));
    if (diffDays >= 0 && diffDays < 7) {
      scopedDailyRevenue[6 - diffDays] += Number(s.codFee || 0) + Number(s.deliveryFee || 0);
    }
  });

  const computedStats = {
    total: filteredShipments.length,
    delivered: deliveredShipments.length,
    progress: filteredShipments.filter(s => s.status === 'Out for Delivery' || s.status === 'قيد التوصيل').length,
    warehouse: filteredShipments.filter(s => s.status === 'In Warehouse' || s.status === 'في المخزن' || s.status === 'Printed').length,
    registered: filteredShipments.filter(s => s.status === 'Registered' || s.status === 'قيد الانتظار' || s.status === 'في انتظار الموافقة').length,
    returned: filteredShipments.filter(s => s.status === 'Returned' || s.status === 'مرتجع').length,
    totalCodCollected: deliveredShipments.reduce((sum, s) => sum + Number(s.price || 0), 0),
    grossProfits: deliveredShipments.reduce((sum, s) => sum + Number(s.delivery_fee || s.deliveryFee || 0) + Number(s.cod_fee || s.codFee || 0), 0),
    netCompanyProfits: netCompanyProfitsVal,
    totalExpenses: totalExpensesVal,
    netProfitAfterExpenses: netCompanyProfitsVal - totalExpensesVal,
    totalRevenue: netCompanyProfitsVal,
    pendingPayouts: filteredPayouts.filter(p => p.status === 'Pending').reduce((sum, p) => sum + Number(p.amount || 0), 0),
    totalMerchantBalance: scopedMerchants.reduce((sum, m) => sum + Number(m.walletBalance || 0), 0),
    driversPendingSettlement: scopedDrivers.reduce((sum, d) => sum + Number(d.pendingSettlement || 0), 0),
    activeDrivers: scopedDrivers.filter(d => d.active).length,
    dailyRevenue: scopedDailyRevenue,
    pendingPayoutsCount: filteredPayouts.filter(p => p.status === 'Pending').length,
  };

  return (
    <AppContext.Provider value={{
      theme,
      lang,
      toggleTheme,
      toggleLang,
      loading,

      // Date Filters
      dateFilter,
      setDateFilter,
      customDateRange,
      setCustomDateRange,

      // Auth & Employees
      currentUser,
      isSuperAdmin,
      login,
      logout: () => {
        setCurrentUser(null);
        setActiveBranchFilter('MAIN');
        localStorage.removeItem('vanex_current_user_prod_v1');
        localStorage.removeItem('vanex_current_user');
      },
      updateAdminData,
      getAdminData,
      employees: scopedEmployees,
      saveEmployee: wrapAction((emp) => db.saveEmployee({ ...emp, branchId: emp.branchId || effectiveBranchId })),
      deleteEmployee: wrapAction(db.deleteEmployee),

      // Multi-Branch State & Actions
      branches,
      activeBranchFilter,
      setActiveBranchFilter,
      effectiveBranchId,
      activeBranchObj,
      saveBranch: wrapAction(db.saveBranch),
      deleteBranch: wrapAction(db.deleteBranch),
      toggleBranchStatus: wrapAction(db.toggleBranchStatus),
      assignEntityToBranch: wrapAction(db.assignEntityToBranch),
      interBranchSettlements,
      tripTransportFees,
      saveTripTransportFee: wrapAction((tripId, amount, metaInfo = {}) => db.saveTripTransportFee(tripId, amount, {
        ...metaInfo,
        branchId: metaInfo.branchId || effectiveBranchId,
        actor: currentUser?.name || 'المدير العام',
      }), ['branches', 'expenses', 'safes', 'txLog']),
      expenses: filteredExpenses,
      allExpenses: expenses,
      addExpense: wrapAction((payload) => db.addExpense({
        ...payload,
        branchId: payload.branchId || effectiveBranchId,
        actor: currentUser?.name || 'المدير العام',
      }), ['expenses', 'safes', 'txLog']),
      deleteExpense: wrapAction(db.deleteExpense, ['expenses', 'safes', 'txLog']),
      settleBetweenBranches: wrapAction((payload) => db.settleBetweenBranches({
        ...payload,
        actor: currentUser?.name || 'المدير العام',
      }), ['branches', 'safes', 'txLog']),

      // Unfiltered Global Data (for Super Admin's Branches Manager Inspector)
      allShipments: shipmentsList,
      allMerchants: merchants,
      allDrivers: drivers,
      allPayouts: payoutRequests,
      allTransactions: transactionLog,
      allSettlements: driverSettlements,
      allSafes: safes,
      allSafeTransactions: safeTransactions,
      allEmployees: employees,

      // Scoped App States (Filtered by Active System / Branch + Date)
      shipmentsList: filteredShipments,
      merchants: scopedMerchants,
      payoutRequests: filteredPayouts,
      transactionLog: filteredTxLog,
      drivers: scopedDrivers,
      driverSettlements: filteredSettlements,
      cityPricing: scopedCityPricing,
      hqCityPricing: cityPricing,
      branchPricingOverrides,
      tickets: filteredTickets,
      safes: scopedSafes,
      safeTransactions: scopedSafeTransactions,
      dashboardStats: computedStats,
      refreshAllData,

      // Global App Actions (Automatically Branch-Scoped + Targeted/Optimistic Updates)
      addShipment: wrapAction((data) => db.addShipment({
        ...data,
        branchId: data.branchId || effectiveBranchId,
        senderCity: data.senderCity || activeBranchObj?.city || 'طرابلس'
      }), ['shipments']),
      editShipment: optimisticEditShipment,
      deleteShipment: optimisticDeleteShipment,
      updateShipmentStatus: optimisticUpdateShipmentStatus,
      bulkUpdateShipmentStatuses,
      assignDriverToShipment: wrapAction(db.assignDriverToShipment, ['shipments', 'drivers']),
      assignBranchToShipment: wrapAction(tripsDb.assignBranchToShipment, ['shipments', 'coreTrips']),
      coreTrips: scopedCoreTrips,
      allCoreTrips: coreTrips,
      bulkAssignAndCreateTrip: wrapAction((payload) => tripsDb.bulkAssignAndCreateTrip({
        ...payload,
        sourceBranchId: payload.sourceBranchId || effectiveBranchId,
        actor: currentUser?.name || 'المدير العام'
      }), ['shipments', 'coreTrips', 'drivers']),
      updateCoreTripStatus: optimisticUpdateCoreTripStatus,
      recordWaybillPrinted: optimisticRecordWaybillPrinted,
      addMerchant: wrapAction((data) => db.addMerchant({
        ...data,
        branchId: data.branchId || effectiveBranchId
      }), ['merchants']),
      inspectMerchantRelations: db.inspectMerchantRelations,
      deleteMerchant: wrapAction(db.deleteMerchant, ['merchants']),
      toggleUserVerification: optimisticToggleMerchantVerification,
      approvePayoutRequest: wrapAction((id, safeId) => {
        const defaultSafe = db.getBranchMainSafeId(effectiveBranchId);
        const resolvedSafe = (safeId && (effectiveBranchId === 'MAIN' || safeId !== 'SAFE-001')) ? safeId : defaultSafe;
        return db.approvePayoutRequest(id, resolvedSafe);
      }, ['payouts', 'merchants', 'safes', 'txLog']),
      rejectPayoutRequest: wrapAction(db.rejectPayoutRequest, ['payouts']),
      manualCredit: wrapAction((merchantId, amount, description, type = 'payout', safeId) => {
        const defaultSafe = db.getBranchMainSafeId(effectiveBranchId);
        const resolvedSafe = (safeId && (effectiveBranchId === 'MAIN' || safeId !== 'SAFE-001')) ? safeId : defaultSafe;
        return db.manualCredit(merchantId, amount, description, type, resolvedSafe);
      }, ['merchants', 'safes', 'txLog']),
      addDriver: wrapAction((data) => db.addDriver({
        ...data,
        branchId: data.branchId || effectiveBranchId,
        zone: data.zone || activeBranchObj?.city || 'طرابلس'
      }), ['drivers']),
      editDriver: wrapAction(db.editDriver, ['drivers']),
      deleteDriver: wrapAction(db.deleteDriver, ['drivers']),
      toggleDriverStatus: wrapAction(db.toggleDriverStatus, ['drivers']),
      settleDriver: wrapAction((driverId, amount, note, safeId) => {
        const defaultSafe = db.getBranchMainSafeId(effectiveBranchId);
        const resolvedSafe = (safeId && (effectiveBranchId === 'MAIN' || safeId !== 'SAFE-001')) ? safeId : defaultSafe;
        return db.settleDriver(driverId, amount, note, resolvedSafe);
      }, ['drivers', 'settlements', 'safes', 'txLog']),
      updateCityFee: wrapAction((city, fee, codFee) => db.updateCityFee(city, fee, codFee, effectiveBranchId), ['pricing']),
      toggleCityActive: wrapAction((city) => db.toggleCityActive(city, effectiveBranchId), ['pricing']),
      addCity: wrapAction((city, fee, codFee) => db.addCity(city, fee, codFee, effectiveBranchId), ['pricing']),
      deleteCity: wrapAction((city) => db.deleteCity(city, effectiveBranchId), ['pricing']),
      addSafe: wrapAction((data) => db.addSafe({
        ...data,
        branchId: data.branchId || effectiveBranchId,
        branch: data.branch || activeBranchObj?.name || 'الفرع الرئيسي'
      }), ['safes']),
      updateSafe: wrapAction(db.updateSafe, ['safes']),
      deleteSafe: wrapAction(db.deleteSafe, ['safes']),
      recordSafeTransaction: wrapAction(db.recordSafeTransaction, ['safes', 'txLog']),
      transferBetweenSafes: wrapAction(db.transferBetweenSafes, ['safes', 'txLog']),
      resetSystemData: wrapAction(db.resetSystemData),
      updateTicketStatus: wrapAction(db.updateTicketStatus, ['tickets']),
      addTicketReply: wrapAction(db.addTicketReply, ['tickets']),

      // Cooperating Entities Standalone Module State & Actions
      cooperatingPartners: scopedCoopPartners,
      partnerTrips: scopedCoopTrips,
      partnerShipments: scopedCoopShipments,
      partnerLogs: scopedCoopLogs,
      partnerCustodies: scopedCoopCustodies,
      partnerSettlements: scopedCoopSettlements,
      saveCoopPartner: wrapAction((data) => partnerDb.savePartner({ ...data, branchId: data.branchId || effectiveBranchId }), ['partners']),
      deleteCoopPartner: wrapAction(partnerDb.deletePartner, ['partners']),
      createCoopTrip: wrapAction((data) => partnerDb.createPartnerTrip({
        ...data,
        branchId: data.branchId || effectiveBranchId,
        actor: currentUser?.name || 'المدير العام'
      }), ['partners']),
      addShipmentsToCoopTrip: wrapAction((data) => partnerDb.addShipmentsToTrip({
        ...data,
        actor: currentUser?.name || 'المدير العام'
      }), ['partners']),
      updateCoopShipmentDetails: wrapAction(partnerDb.updatePartnerShipmentDetails, ['partners']),
      deleteCoopShipment: wrapAction(partnerDb.deletePartnerShipment, ['partners']),
      updateCoopTripStatus: wrapAction((data) => partnerDb.updatePartnerTripStatus({
        ...data,
        actor: currentUser?.name || 'المدير العام'
      }), ['partners']),
      updateCoopShipmentStatus: wrapAction((data) => {
        const defaultSafe = db.getBranchMainSafeId(effectiveBranchId);
        return partnerDb.updatePartnerShipmentStatus({
          ...data,
          safeId: data.safeId || defaultSafe,
          actor: currentUser?.name || 'المدير العام'
        });
      }, ['partners', 'safes', 'txLog']),
      addCoopCustody: wrapAction((data) => {
        const defaultSafe = db.getBranchMainSafeId(effectiveBranchId);
        return partnerDb.addPartnerCustody({
          ...data,
          safeId: data.safeId || defaultSafe,
          branchId: data.branchId || effectiveBranchId,
          actor: currentUser?.name || 'المدير العام'
        });
      }, ['partners', 'safes', 'txLog']),
      createCoopSettlement: wrapAction((data) => {
        const defaultSafe = db.getBranchMainSafeId(effectiveBranchId);
        return partnerDb.createPartnerSettlement({
          ...data,
          safeId: data.safeId || defaultSafe,
          branchId: data.branchId || effectiveBranchId,
          actor: currentUser?.name || 'المدير العام'
        });
      }, ['partners', 'safes', 'txLog'])
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
