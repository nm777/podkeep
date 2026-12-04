import { Button } from '@/components/ui/button';
import { useListReorder } from '@/hooks/use-list-reorder';
import { cn } from '@/lib/utils';
import { type Feed } from '@/types';
import { router } from '@inertiajs/react';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import { useRef, useState } from 'react';

function getInsertionPoint(list: HTMLOListElement, x: number, y: number) {
    const row = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-reorder-index]');
    if (!row || row.parentElement !== list) return null;

    const bounds = row.getBoundingClientRect();
    return Number(row.dataset.reorderIndex) + Number(y >= bounds.top + bounds.height / 2);
}

function insertionLineClass(index: number, count: number, insertionPoint: number | null) {
    const line = 'after:pointer-events-none after:absolute after:inset-x-0 after:z-10 after:h-1 after:bg-primary';

    if (insertionPoint === index) return cn(line, 'after:top-0 after:-translate-y-1/2');
    if (insertionPoint === count && index === count - 1) return cn(line, 'after:bottom-0 after:translate-y-1/2');

    return '';
}

export default function FeedOrderEditor({ feeds, onClose }: { feeds: Feed[]; onClose: () => void }) {
    const [draft, setDraft] = useState(feeds);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [insertionPoint, setInsertionPoint] = useState<number | null>(null);
    const draggedIndex = useRef<number | null>(null);
    const { move } = useListReorder(draft, setDraft);

    const clearDrag = () => {
        draggedIndex.current = null;
        setInsertionPoint(null);
    };

    const showInsertionPoint = (list: HTMLOListElement, x: number, y: number) => {
        if (draggedIndex.current !== null) setInsertionPoint(getInsertionPoint(list, x, y));
    };

    const drop = (list: HTMLOListElement, x: number, y: number) => {
        const from = draggedIndex.current;
        const point = getInsertionPoint(list, x, y);
        if (from !== null && point !== null) move(from, point > from ? point - 1 : point);
        clearDrag();
    };

    const save = () => {
        setSaving(true);
        setError('');
        router.put(
            route('feeds.reorder'),
            { feed_ids: draft.map((feed) => feed.id) },
            {
                preserveScroll: true,
                onSuccess: onClose,
                onError: (errors) => setError(Object.values(errors)[0] ?? 'Could not save the feed order. Try again.'),
                onFinish: () => setSaving(false),
            },
        );
    };

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">Drag feeds or use the arrows to put your favorites first.</p>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" disabled={saving} onClick={onClose}>
                        Cancel
                    </Button>
                    <Button size="sm" disabled={saving} onClick={save}>
                        {saving ? 'Saving…' : 'Save order'}
                    </Button>
                </div>
            </div>
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            )}
            <ol
                className="divide-y rounded-lg border"
                onDragOver={(event) => {
                    if (draggedIndex.current === null) return;

                    event.preventDefault();
                    showInsertionPoint(event.currentTarget, event.clientX, event.clientY);
                }}
                onDragLeave={(event) => {
                    if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) {
                        setInsertionPoint(null);
                    }
                }}
                onDrop={(event) => {
                    if (draggedIndex.current === null) return;

                    event.preventDefault();
                    drop(event.currentTarget, event.clientX, event.clientY);
                }}
                onTouchMove={(event) => {
                    const touch = event.changedTouches[0];
                    showInsertionPoint(event.currentTarget, touch.clientX, touch.clientY);
                }}
                onTouchEnd={(event) => {
                    const touch = event.changedTouches[0];
                    drop(event.currentTarget, touch.clientX, touch.clientY);
                }}
                onTouchCancel={clearDrag}
            >
                {draft.map((feed, index) => (
                    <li
                        key={feed.id}
                        data-reorder-index={index}
                        className={cn('relative flex items-center gap-2 px-3 py-2', insertionLineClass(index, draft.length, insertionPoint))}
                    >
                        <span
                            aria-hidden="true"
                            draggable={!saving}
                            className="cursor-grab touch-none p-2 text-muted-foreground select-none active:cursor-grabbing"
                            onDragStart={(event) => {
                                event.dataTransfer.setData('text/plain', String(feed.id));
                                event.dataTransfer.effectAllowed = 'move';
                                draggedIndex.current = index;
                            }}
                            onDragEnd={clearDrag}
                            onTouchStart={() => {
                                if (!saving) draggedIndex.current = index;
                            }}
                        >
                            <GripVertical className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1 text-sm font-medium wrap-break-word">{feed.title}</span>
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Move ${feed.title} up`}
                            disabled={saving || index === 0}
                            onClick={() => move(index, index - 1)}
                        >
                            <ArrowUp className="size-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Move ${feed.title} down`}
                            disabled={saving || index === draft.length - 1}
                            onClick={() => move(index, index + 1)}
                        >
                            <ArrowDown className="size-4" />
                        </Button>
                    </li>
                ))}
            </ol>
        </div>
    );
}
