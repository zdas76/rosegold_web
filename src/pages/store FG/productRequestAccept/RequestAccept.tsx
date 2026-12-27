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
  Tooltip,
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
import { useGetUnitsQuery } from '../../../redux/features/unit/unit.api';
import { VoucherType } from '../../../types/types';

const RequestAccept: React.FC = () => {
  const navigate = useNavigate();

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // RTK Query: fetch TRANSFER requests from /internal-transaction/request?voucherType=TRANSFER
  const {
    data: internalTxRes,
    isLoading: isTxLoading,
    isFetching: isTxFetching,
    refetch,
  } = useGetRequestAllQuery(VoucherType.TRANSFER, { pollingInterval: 10000, skipPollingIfUnfocused: true });

  // Master products & units lookup
  const { data: productsData } = useGetProductsQuery({});
  const { data: unitsData } = useGetUnitsQuery({});

  const unitsMap = useMemo(() => {
    const map = new Map<number, string>();
    if (Array.isArray(unitsData?.data)) {
      unitsData.data.forEach((u: any) => map.set(Number(u.id), u.name));
    }
    return map;
  }, [unitsData]);

  const productsMap = useMemo(() => {
    const map = new Map<number, any>();
    if (Array.isArray(productsData?.data)) {
      productsData.data.forEach((p: any) => map.set(Number(p.id), p));
    }
    return map;
  }, [productsData]);

  const getProductInfo = (it: any) => {
    const pId = it?.productId != null ? Number(it.productId) : it?.product?.id != null ? Number(it.product.id) : null;
    const masterProd = pId != null ? productsMap.get(pId) : null;
    const prod = it?.product || masterProd;
    const name = prod?.name || it?.productName || (pId != null ? `Product #${pId}` : (it?.id ? `Item #${it.id}` : '-'));
    const unitName = prod?.unit?.name || (prod?.unitId && unitsMap.get(prod.unitId)) || it?.unit || 'Pcs';
    return { pId, prod, name, unitName };
  };

  // Raw vouchers array from backend
  const allVouchers: any[] = useMemo(() => {
    return Array.isArray(internalTxRes?.data) ? internalTxRes.data : [];
  }, [internalTxRes]);

  // Filtered vouchers list based on search and status
  const filteredVouchers = useMemo(() => {
    return allVouchers.filter((item: any) => {
      const voucherNo =
        item?.voucherNo ||
        item?.requisitionNo ||
        item?.transactionInfo?.voucherNo ||
        (item?.id ? `TRANS-${item.id}` : '');
      const status = (item?.status || 'PENDING').toUpperCase();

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
          (inv: any) => {
            const { name } = getProductInfo(inv);
            return name.toLowerCase().includes(query);
          }
        );
        return matchesNo || matchesItems;
      }

      return true;
    });
  }, [allVouchers, searchTerm, statusFilter, productsMap, unitsMap]);

  // Statistics counts
  const stats = useMemo(() => {
    const total = allVouchers.length;
    let pending = 0;
    let approved = 0;
    let totalQty = 0;

    allVouchers.forEach((v: any) => {
      const s = (v?.status || 'PENDING').toUpperCase();
      if (s === 'APPROVED' || s === 'CONFIRMED' || s === 'ACTIVE') {
        approved += 1;
      } else if (s === 'PENDING') {
        pending += 1;
      }

      const items = v?.requestInventories || v?.items || v?.products || [];
      items.forEach((it: any) => {
        const q = Number(it?.approvalQty ?? it?.requestQty ?? it?.quantity ?? 0);
        totalQty += q;
      });
    });

    return { total, pending, approved, totalQty };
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
        const from =
          record?.requestInventories?.[0]?.fromDepartment ||
          record?.fromDepartment ||
          record?.fromStore ||
          'PRODUCTION';
        const to =
          record?.requestInventories?.[0]?.toDepartment ||
          record?.toDepartment ||
          record?.toStore ||
          'FG_STORE';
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
      title: 'Transferred Products',
      key: 'products',
      render: (_: any, record: any) => {
        const items = record?.requestInventories || record?.items || record?.products || [];
        if (!items || items.length === 0) {
          return <span className="text-slate-400 italic text-xs">No products listed</span>;
        }

        const previewItems = items.slice(0, 2);
        const remaining = items.length - 2;

        return (
          <div className="space-y-1">
            {previewItems.map((it: any, idx: number) => {
              const { name, unitName } = getProductInfo(it);
              const qty = Number(it?.approvalQty ?? it?.requestQty ?? it?.quantity ?? 0);
              return (
                <div key={idx} className="flex items-center gap-1.5 text-xs">
                  <span className="font-medium text-slate-800 line-clamp-1 max-w-[200px]">{name}</span>
                  <span className="text-slate-400 text-[11px] font-mono">× {qty} {unitName}</span>
                </div>
              );
            })}
            {remaining > 0 && (
              <Tooltip
                title={items
                  .slice(2)
                  .map((it: any) => {
                    const { name } = getProductInfo(it);
                    const qty = it?.approvalQty ?? it?.requestQty ?? it?.quantity ?? 0;
                    return `${name} (${qty})`;
                  })
                  .join(', ')}
              >
                <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200/60 cursor-pointer">
                  +{remaining} more product(s)
                </span>
              </Tooltip>
            )}
          </div>
        );
      },
    },
    {
      title: 'Total Qty',
      key: 'totalQty',
      width: 110,
      align: 'right' as const,
      render: (_: any, record: any) => {
        const items = record?.requestInventories || record?.items || record?.products || [];
        const sum = items.reduce(
          (acc: number, it: any) => acc + Number(it?.approvalQty ?? it?.requestQty ?? it?.quantity ?? 0),
          0
        );
        return (
          <span className="font-mono font-bold text-slate-900 text-xs">
            {sum > 0 ? sum.toLocaleString() : (record?.totalQuantity != null ? Number(record.totalQuantity).toLocaleString() : '-')}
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
      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-[0_4px_24px_-2px_rgba(15,23,42,0.06),0_1px_3px_0_rgba(15,23,42,0.04)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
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
            <p className="text-xs text-slate-400 m-0 mt-0.5">
              Review, accept, and confirm incoming finished product transfer requisitions into Finished Goods inventory
            </p>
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
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.03)]">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
            Total Requisitions
          </span>
          <span className="text-xl font-extrabold text-slate-800 font-mono block">
            {stats.total.toLocaleString()}
          </span>
          <span className="text-[10px] text-slate-400 block mt-1">All incoming transfer requests</span>
        </div>

        <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-200/70 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">
              Pending Acceptance
            </span>
            {stats.pending > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            )}
          </div>
          <span className="text-xl font-extrabold text-amber-700 font-mono block">
            {stats.pending.toLocaleString()}
          </span>
          <span className="text-[10px] text-amber-600/80 block mt-1">Awaiting store confirmation</span>
        </div>

        <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-200/70 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.03)]">
          <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block mb-1">
            Accepted / Approved
          </span>
          <span className="text-xl font-extrabold text-emerald-700 font-mono block">
            {stats.approved.toLocaleString()}
          </span>
          <span className="text-[10px] text-emerald-600/80 block mt-1">Received into FG inventory</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.03)]">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
            Total Transfer Volume
          </span>
          <span className="text-xl font-extrabold text-slate-800 font-mono block">
            {stats.totalQty.toLocaleString()}
          </span>
          <span className="text-[10px] text-slate-400 block mt-1">Cumulative units transferred</span>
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
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-bold text-slate-800 m-0 uppercase tracking-wider">
              Transfer Requisitions (PRODUCTION → FG_STORE)
            </h2>
            <Badge
              count={`${filteredVouchers.length} item(s)`}
              className="font-semibold text-[11px]"
              style={{ backgroundColor: '#F3F4F6', color: '#4B5563', border: '1px solid #E5E7EB' }}
            />
          </div>
        </div>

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
