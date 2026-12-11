import { useEffect } from "react";
import { useQueries } from "@tanstack/react-query";
import { orderService } from "../services/orderService";
import { useOrderStore } from "../stores/orderStore";
import { isValidOrderId } from "../utils/order.utils";

const POLL_INTERVAL_MS = 5_000;

export const useSentOrderCancellation = () => {
  const sentOrders = useOrderStore((state) => state.sentOrders);
  const updateOrderStatus = useOrderStore((state) => state.updateOrderStatus);
  const ordersToCheck = sentOrders.filter(
    (order) => order.status !== "canceled" && isValidOrderId(order.id),
  );

  const canceledOrderIds = useQueries({
    queries: ordersToCheck.map(({ id }) => ({
      queryKey: ["sent-order-status", id],
      queryFn: ({ signal }) => orderService.getOrderStatus(id, signal),
      staleTime: 0,
      refetchInterval: POLL_INTERVAL_MS,
    })),
    combine: (results) =>
      results.flatMap((result, index) =>
        result.data === "canceled" ? [ordersToCheck[index].id] : [],
      ),
  });

  useEffect(() => {
    canceledOrderIds.forEach((id) => updateOrderStatus(id, "canceled"));
  }, [canceledOrderIds, updateOrderStatus]);
};
