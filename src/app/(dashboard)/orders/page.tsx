import MainContainer from "@/components/dashboard_layout/MainContainer";
import ListOrdersTable from "@/components/order/ListOrdersTable";
import ListOrdersHeader from "@/components/order/ListOrdersHeader";

export default function OrdersPage() {
	return (
		<>
			<MainContainer 
				headerContent={<><ListOrdersHeader /></>}
				mainContent={<ListOrdersTable />}
			/>
		</>
	)
}
