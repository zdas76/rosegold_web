/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router';
import {
  Table,
  Button,
  Input,
  Select,
  Tag,
  Badge,
  Tabs,
} from 'antd';
import {
  EyeOutlined,
  CheckCircleOutlined,
  ReloadOutlined,
  SearchOutlined,
  InboxOutlined,
  ClockCircleOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  useGetRequestAllQuery,
} from '../../../redux/features/internalTranscation/internalTranscation.api';
import { useGetProductsQuery } from '../../../redux/features/product/product.api';
import { VoucherType } from '../../../types/types';

const RequestAccept: React.FC = () => {
  const navigate = useNavigate();

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [routeTab, setRouteTab] = useState<'ALL' | 'PENDING' | 'PRODUCTION_TO_FG' | 'RMPM_TO_FG'>('ALL');

  // RTK Query: fetch TRANSFER requests from /internal-transaction/request?voucherType=TRANSFER
  const {
    data: internalTxRes,
    isLoading: isTxLoading,
    isFetching: isTxFetching,
    refetch,
  } = useGetRequestAllQuery(VoucherType.TRANSFER, { pollingInterval: 10000, skipPollingIfUnfocused: true });

  // Master products lookup
  const { data: productsData } = useGetProductsQuery({});

  const productsMap = useMemo(() => {
    const map = new Map<number, any>();
    if (Array.isArray(productsData?.data)) {
      productsData.data.forEach((p: any) => map.set(Number(p.id), p));
    }
    return map;
  }, [productsData]);

  const getProductName = (it: any) => {
    const pId = it?.productId != null ? Number(it.productId) : it?.product?.id != null ? Number(it.product.id) : null;
    const masterProd = pId != null ? productsMap.get(pId) : null;
    const prod = it?.product || masterProd;
    return prod?.name || it?.productName || (pId != null ? `Product #${pId}` : (it?.id ? `Item #${it.id}` : '-'));
  };

  const getRoute = (item: any) => {
    const from = String(
      item?.fromDepartment ||
      item?.requestInventories?.[0]?.fromDepartment ||
      item?.fromStore ||
      'PRODUCTION'
    ).toUpperCase();
    const to = String(
      item?.toDepartment ||
      item?.requestInventories?.[0]?.toDepartment ||
      item?.toStore ||
      'FG_STORE'
    ).toUpperCase();
    return { from, to };
  };

  // Raw vouchers array from backend
  const allVouchers: any[] = useMemo(() => {
    return Array.isArray(internalTxRes?.data) ? internalTxRes.data : [];
  }, [internalTxRes]);

  // All pending vouchers together (independent of route tab & status filter)
  const pendingVouchers = useMemo(() => {
    return allVouchers.filter(
      (item: any) => (item?.status || 'PENDING').toUpperCase() === 'PENDING'
    );
  }, [allVouchers]);

  // Route tab counts
  const tabCounts = useMemo(() => {
    let productionToFg = 0;
    let rmpmToFg = 0;

    allVouchers.forEach((item: any) => {
      const { from, to } = getRoute(item);
      if (from === 'PRODUCTION' && to === 'FG_STORE') productionToFg += 1;
      if (from === 'RMPM_STORE' && to === 'FG_STORE') rmpmToFg += 1;
    });

    return { all: allVouchers.length, productionToFg, rmpmToFg };
  }, [allVouchers]);

  // Filtered vouchers list based on route tab, search and status
  const filteredVouchers = useMemo(() => {
    return allVouchers.filter((item: any) => {
      const { from, to } = getRoute(item);
      const status = (item?.status || 'PENDING').toUpperCase();
      if (routeTab === 'PENDING' && status !== 'PENDING') {
        return false;
      }
      if (routeTab === 'PRODUCTION_TO_FG' && !(from === 'PRODUCTION' && to === 'FG_STORE')) {
        return false;
      }
      if (routeTab === 'RMPM_TO_FG' && !(from === 'RMPM_STORE' && to === 'FG_STORE')) {
        return false;
      }
      const voucherNo =
        item?.voucherNo ||
        item?.requisitionNo ||
        item?.transactionInfo?.voucherNo ||
        (item?.id ? `TRANS-${item.id}` : '');

      // Status filter
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'PENDING' && status !== 'PENDING') return false;
        if (statusFilter === 'APPROVED' && status !== 'APPROVED' && status !== 'CONFIRMED' && status !== 'ACTIVE') return false;
        if (statusFilter === 'REJECTED' && status !== 'REJECTED') return false;
      }

      // Search filter
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchesNo = voucherNo.toLowerCase().includes(query);
        const matchesItems = (item?.requestInventories || item?.items || item?.products || []).some(
          (inv: any) => getProductName(inv).toLowerCase().includes(query)
        );
        return matchesNo || matchesItems;
      }

      return true;
    });
  }, [allVouchers, routeTab, searchTerm, statusFilter, productsMap]);

  // Statistics counts
  const stats = useMemo(() => {
    const total = allVouchers.length;
    let pending = 0;
    let approved = 0;
    let totalItems = 0;

    allVouchers.forEach((v: any) => {
      const s = (v?.status || 'PENDING').toUpperCase();
      if (s === 'APPROVED' || s === 'CONFIRMED' || s === 'ACTIVE') {
        approved += 1;
      } else if (s === 'PENDING') {
        pending += 1;
      }

      const items = v?.requestInventories || [];
      totalItems += items.length;
    });

    return { total, pending, approved, totalItems };
  }, [allVouchers]);

  // Main table columns
  const columns = [
    {
      title: 'SI',
      key: 'si',
      width: 50,
      align: 'center' as const,
      render: (_: any, __: any, index: number) => (
        <span className="font-mono text-slate-500 font-semibold text-xs">{index + 1}</span>
      ),
    },
    {
      title: 'Voucher No',
      key: 'voucherNo',
      width: 170,
      render: (_: any, record: any) => {
        const no =
          record?.voucherNo ||
          record?.requisitionNo ||
          record?.transactionInfo?.voucherNo ||
          (record?.id ? `TRANS-${record.id}` : record?.transactionId ? `TRANS-${record.transactionId}` : '-');
        return (
          <div>
            <span className="font-mono font-bold text-slate-800 text-xs block">{no}</span>
            <span className="text-[10px] text-slate-400 font-mono">ID: {record?.id || record?.transactionId || '-'}</span>
          </div>
        );
      },
    },
    {
      title: 'Date',
      key: 'date',
      width: 110,
      render: (_: any, record: any) => {
        const rawDate = record?.date || record?.transactionInfo?.date || record?.createdAt;
        const formatted = rawDate ? dayjs(rawDate).format('DD-MMM-YYYY') : '-';
        return <span className="text-xs text-slate-700 font-medium">{formatted}</span>;
      },
    },
    {
      title: 'Route',
      key: 'route',
      width: 220,
      render: (_: any, record: any) => {
        const { from, to } = getRoute(record);
        return (
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Tag color="blue" className="text-[10px] m-0 px-2 py-0.5 rounded font-mono">
              {from}
            </Tag>
            <ArrowRightOutlined className="text-slate-400 text-[10px]" />
            <Tag color="green" className="text-[10px] m-0 px-2 py-0.5 rounded font-mono">
              {to}
            </Tag>
          </div>
        );
      },
    },
    {
      title: 'Total Items',
      key: 'totalItems',
      width: 110,
      align: 'right' as const,
      render: (_: any, record: any) => {
        const items = record?.requestInventories || record?.items || record?.products || [];
        return (
          <span className="font-mono font-bold text-slate-900 text-xs">
            {items.length.toLocaleString()}
          </span>
        );
      },
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      align: 'center' as const,
      render: (status: string) => {
        const s = status?.toUpperCase() || 'PENDING';
        const isApproved = s === 'APPROVED' || s === 'CONFIRMED' || s === 'ACTIVE';
        const isRejected = s === 'REJECTED';

        if (isApproved) {
          return (
            <Tag color="green" icon={<CheckCircleOutlined />} className="font-semibold text-[11px] uppercase m-0 px-2 py-0.5 rounded">
              Accepted
            </Tag>
          );
        }
        if (isRejected) {
          return (
            <Tag color="red" className="font-semibold text-[11px] uppercase m-0 px-2 py-0.5 rounded">
              Rejected
            </Tag>
          );
        }
        return (
          <Tag color="gold" icon={<ClockCircleOutlined />} className="font-semibold text-[11px] uppercase m-0 px-2 py-0.5 rounded inline-flex items-center gap-1.5">
            Pending
          </Tag>
        );
      },
    },
    {
      title: 'Action',
      key: 'action',
      width: 110,
      align: 'center' as const,
      render: (_: any, record: any) => {
        const targetId = record?.id ?? record?.transactionId;

        return (
          <div className="flex items-center justify-center gap-1.5">
            <Button
              icon={<EyeOutlined />}
              size="small"
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-lg"
              onClick={() => navigate(`/dashboard/store_fg_request_accept/${targetId}`)}
              title="View full details and audit logs"
            >
              Details
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-[1400px] mx-auto text-xs">
      <style>{`
        .fg-request-table .ant-table-tbody > tr.row-pending > td {
          background-color: rgba(254, 243, 199, 0.65) !important;
        }
        .fg-request-table .ant-table-tbody > tr.row-pending:hover > td {
          background-color: rgba(253, 230, 138, 0.7) !important;
        }
        .fg-request-table .ant-table-tbody > tr.row-pending > td:first-child {
          box-shadow: inset 3px 0 0 #d97706;
        }
      `}</style>
      {/* Top Header Card */}
      <div className="bg-white p-3 rounded-lg border border-slate-200/90 shadow-[0_4px_24px_-2px_rgba(15,23,42,0.06),0_1px_3px_0_rgba(15,23,42,0.04)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-700 flex items-center justify-center font-bold text-xl shadow-xs">
            <InboxOutlined />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg md:text-xl font-bold text-slate-800 m-0 tracking-tight">
                Request Accept (Finished Goods)
              </h1>
              <Tag color="cyan" className="font-semibold text-[11px] px-2 py-0.5 rounded-full m-0 font-mono">
                TRANSFER
              </Tag>
              <Tag color="gold" className="font-semibold text-[11px] px-2 py-0.5 rounded-full m-0 font-mono">
                PRODUCTION → FG_STORE
              </Tag>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            icon={<ReloadOutlined spin={isTxFetching} />}
            onClick={() => refetch()}
            className="rounded-lg h-9 text-xs font-semibold text-slate-600 hover:text-slate-800"
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Metric / Stat Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Requisitions */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.03)]">
          <div className="flex justify-between items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Total Requisitions
            </span>
            <span className="text-xl font-extrabold text-slate-800 font-mono rounded-full flex items-center justify-center border border-gray-300 size-10 shrink-0">
              {stats.total.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Pending Acceptance */}
        <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-200/70 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.03)]">
          <div className="flex justify-between items-center gap-2">
            <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">
              Pending Acceptance
            </span>
            <span className="text-xl font-extrabold text-amber-700 font-mono rounded-full flex items-center justify-center border border-amber-300 size-10 shrink-0">
              {stats.pending.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Accepted / Approved */}
        <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-200/70 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.03)]">
          <div className="flex justify-between items-center gap-2">
            <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
              Accepted / Approved
            </span>
            <span className="text-xl font-extrabold text-emerald-700 font-mono rounded-full flex items-center justify-center border border-emerald-300 size-10 shrink-0">
              {stats.approved.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Total Items */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.03)]">
          <div className="flex justify-between items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Total Items
            </span>
            <span className="text-xl font-extrabold text-slate-800 font-mono rounded-full flex items-center justify-center border border-gray-300 size-10 shrink-0">
              {stats.totalItems.toLocaleString()}
            </span>
          </div>
        </div>
      </div>


      {/* Search & Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_-3px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <Input
            placeholder="Search voucher no, product name..."
            prefix={<SearchOutlined className="text-slate-400 text-xs" />}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            allowClear
            className="w-full sm:w-72 rounded-lg text-xs"
          />

          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            className="w-full sm:w-40 rounded-lg text-xs"
            options={[
              { value: 'ALL', label: 'All Statuses' },
              { value: 'PENDING', label: 'Pending Only' },
              { value: 'APPROVED', label: 'Accepted Only' },
              { value: 'REJECTED', label: 'Rejected Only' },
            ]}
          />
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium w-full sm:w-auto justify-end">
          <span>Showing {filteredVouchers.length} of {allVouchers.length} request(s)</span>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white p-4 md:p-5 rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_-3px_rgba(15,23,42,0.04)]">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-2">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-bold text-slate-800 m-0 uppercase tracking-wider">
              Transfer Requisitions (FG_STORE)
            </h2>
            <Badge
              count={`${filteredVouchers.length} item(s)`}
              className="font-semibold text-[11px]"
              style={{ backgroundColor: '#F3F4F6', color: '#4B5563', border: '1px solid #E5E7EB' }}
            />
          </div>
        </div>

        <Tabs
          activeKey={routeTab}
          onChange={(key) => setRouteTab(key as 'ALL' | 'PENDING' | 'PRODUCTION_TO_FG' | 'RMPM_TO_FG')}
          className="mb-2"
          items={[
            {
              key: 'ALL',
              label: (
                <span className="text-xs font-semibold flex items-center gap-1.5">
                  All
                  <Badge
                    count={tabCounts.all}
                    showZero
                    style={{ backgroundColor: '#64748b', fontSize: 10 }}
                  />
                </span>
              ),
            },
            {
              key: 'PENDING',
              label: (
                <span className="text-xs font-semibold flex items-center gap-1.5">
                  Pending
                  <Badge
                    count={pendingVouchers.length}
                    showZero
                    style={{ backgroundColor: '#d97706', fontSize: 10 }}
                  />
                </span>
              ),
            },
            {
              key: 'PRODUCTION_TO_FG',
              label: (
                <span className="text-xs font-semibold flex items-center gap-1.5">
                  PRODUCTION → FG
                  <Badge
                    count={tabCounts.productionToFg}
                    showZero
                    style={{ backgroundColor: '#2563eb', fontSize: 10 }}
                  />
                </span>
              ),
            },
            {
              key: 'RMPM_TO_FG',
              label: (
                <span className="text-xs font-semibold flex items-center gap-1.5">
                  RMPM → FG
                  <Badge
                    count={tabCounts.rmpmToFg}
                    showZero
                    style={{ backgroundColor: '#d97706', fontSize: 10 }}
                  />
                </span>
              ),
            },
          ]}
        />

        <Table
          dataSource={filteredVouchers}
          columns={columns}
          rowKey={(record: any) =>
            record?.id ??
            Math.random()
          }
          loading={isTxLoading}
          size="small"
          className="fg-request-table"
          rowClassName={(record: any) => {
            const s = (record?.status || 'PENDING').toUpperCase();
            return s === 'PENDING' ? 'row-pending' : '';
          }}
          scroll={{ x: 950 }}
          locale={{
            emptyText: isTxLoading
              ? 'Loading transfer requisitions...'
              : 'No transfer requisitions found matching the selected criteria.',
          }}
          pagination={{ pageSize: 20, showSizeChanger: true }}
        />
      </div>
    </div>
  );
};

export default RequestAccept;
