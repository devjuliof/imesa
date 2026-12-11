import { useEffect } from "react";
import { useQueries } from "@tanstack/react-query";
import { orderService } from "../services/orderService";
import { useOrderStore } from "../stores/orderStore";
import { isValidOrderId } from "../utils/order.utils";

const POLL_INTERVAL_MS = 5_000;

export const useSentOrderCancellation = () => {
  const sentOrders = useOrderStore((state) => state.sentOrders);
  const syncOrder = useOrderStore((state) => state.syncOrder);
  const ordersToCheck = sentOrders.filter(
    (order) => order.status !== "canceled" && isValidOrderId(order.id),
  );

  const orderSnapshots = useQueries({
    queries: ordersToCheck.map(({ id }) => ({
      queryKey: ["sent-order", id],
      queryFn: ({ signal }) => orderService.getOrder(id, signal),
      staleTime: 0,
      refetchInterval: POLL_INTERVAL_MS,
    })),
    combine: (results) =>
      results.flatMap((result) => result.data ? [result.data] : []),
  });

  useEffect(() => {
    orderSnapshots.forEach((order) => syncOrder(order.id, order));
  }, [orderSnapshots, syncOrder]);
};
