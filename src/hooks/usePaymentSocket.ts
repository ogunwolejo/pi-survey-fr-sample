"use client";

import { useEffect, useCallback } from "react";
import { useSocket } from "./useSocket";

export interface PaymentCreatedEvent {
  paymentId: string;
  paymentNumber: string;
  amount: number;
  paymentMethod: string;
  status: string;
  orderId: string;
  jobId?: string;
  balanceRemaining: number;
  fullyPaid: boolean;
  orderNumber?: string;
  jobNumber?: string;
}

export interface PaymentStatusChangedEvent {
  paymentId: string;
  oldStatus: string;
  newStatus: string;
  balanceRemaining: number;
  fullyPaid: boolean;
}

export interface PaymentBalanceUpdatedEvent {
  orderId: string;
  amountPaid: number;
  balanceRemaining: number;
  fullyPaid: boolean;
}

interface UsePaymentSocketOptions {
  orderId?: string | null;
  jobId?: string | null;
  dashboard?: boolean;
  onPaymentCreated?: (data: PaymentCreatedEvent) => void;
  onStatusChanged?: (data: PaymentStatusChangedEvent) => void;
  onBalanceUpdated?: (data: PaymentBalanceUpdatedEvent) => void;
}

export function usePaymentSocket(options: UsePaymentSocketOptions) {
  const { joinRoom, emit, on, onReconnect } = useSocket();

  const {
    orderId,
    jobId,
    dashboard,
    onPaymentCreated,
    onStatusChanged,
    onBalanceUpdated,
  } = options;

  useEffect(() => {
    if (orderId) emit("join:order", orderId);
    if (jobId) emit("join:job", jobId);
    if (dashboard) joinRoom("payments");
  }, [orderId, jobId, dashboard, joinRoom, emit]);

  useEffect(() => {
    const cleanups: (() => void)[] = [];

    if (onPaymentCreated) {
      cleanups.push(on<PaymentCreatedEvent>("payment:created", onPaymentCreated));
    }
    if (onStatusChanged) {
      cleanups.push(on<PaymentStatusChangedEvent>("payment:status_changed", onStatusChanged));
    }
    if (onBalanceUpdated) {
      cleanups.push(on<PaymentBalanceUpdatedEvent>("payment:balance_updated", onBalanceUpdated));
    }

    return () => cleanups.forEach((c) => c());
  }, [on, onPaymentCreated, onStatusChanged, onBalanceUpdated]);

  useEffect(() => {
    const handleReconnect = () => {
      if (orderId) emit("join:order", orderId);
      if (jobId) emit("join:job", jobId);
      if (dashboard) joinRoom("payments");
    };

    return onReconnect(handleReconnect);
  }, [orderId, jobId, dashboard, joinRoom, emit, onReconnect]);
}
