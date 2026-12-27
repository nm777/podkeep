export default function SavedStatus({ visible }: { visible: boolean }) {
    return (
        <p
            role="status"
            data-visible={visible}
            className="text-sm text-neutral-600 opacity-0 data-[visible=true]:opacity-100 motion-safe:transition-opacity"
        >
            {visible ? 'Saved' : null}
        </p>
    );
}
