import OrdersFilterButton from "@/components/order/OrdersFilterButton";
import SearchBar from "@/ui/SearchBar";

export default function OrdersHeaderSlot() {
  return (
    <div className="grow sm:grow-[initial] sm:w-[50%] flex items-center gap-2">
      <SearchBar placeholder="Buscar por cliente" />
      <OrdersFilterButton />
    </div>
  );
}
