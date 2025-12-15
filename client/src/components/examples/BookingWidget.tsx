import BookingWidget from '../BookingWidget';

export default function BookingWidgetExample() {
  return (
    <div className="max-w-2xl">
      <BookingWidget variant="page" onSearch={(data) => console.log('Search:', data)} />
    </div>
  );
}
