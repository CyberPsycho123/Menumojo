import { Suspense, type JSX } from "react";
import OrderDetails from "../../components/OrderDetails";

type OrderDetailsPageProps = {
  params: Promise<{ id: string }>;
};

export default function OrderDetailsPage({
  params,
}: OrderDetailsPageProps): JSX.Element {
  return (
    <Suspense fallback={<OrderDetailsLoading />}>
      <OrderDetailsContent params={params} />
    </Suspense>
  );
}

async function OrderDetailsContent({
  params,
}: OrderDetailsPageProps): Promise<JSX.Element> {
  const { id } = await params;
  return <OrderDetails key={id} orderId={id} />;
}

function OrderDetailsLoading(): JSX.Element {
  return (
    <main aria-hidden="true" className="min-h-[60vh] animate-pulse bg-[#fffdf9] px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="h-10 w-2/3 rounded bg-[#f1eee8]" />
        <div className="h-72 rounded-[24px] bg-[#f1eee8]" />
      </div>
    </main>
  );
}
