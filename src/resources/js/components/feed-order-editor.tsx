import { Button } from '@/components/ui/button';
import { useListReorder } from '@/hooks/use-list-reorder';
import { type Feed } from '@/types';
import { router } from '@inertiajs/react';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import { useState } from 'react';

export default function FeedOrderEditor({ feeds, onClose }: { feeds: Feed[]; onClose: () => void }) {
    const [draft, setDraft] = useState(feeds);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const { move, handleDragStart, handleDragEnd, handleDragOver, handleDrop, handleTouchEnd } = useListReorder(draft, setDraft);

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
            <ol className="divide-y rounded-lg border">
                {draft.map((feed, index) => (
                    <li
                        key={feed.id}
                        data-reorder-index={index}
                        onDragOver={handleDragOver}
                        onDrop={(event) => handleDrop(event, index)}
                        className="flex items-center gap-2 px-3 py-2"
                    >
                        <span
                            aria-hidden="true"
                            draggable={!saving}
                            className="cursor-grab touch-none p-2 text-muted-foreground select-none active:cursor-grabbing"
                            onDragStart={(event) => {
                                event.dataTransfer.setData('text/plain', String(feed.id));
                                event.dataTransfer.effectAllowed = 'move';
                                handleDragStart(index);
                            }}
                            onDragEnd={handleDragEnd}
                            onTouchStart={() => {
                                if (!saving) handleDragStart(index);
                            }}
                            onTouchEnd={handleTouchEnd}
                            onTouchCancel={handleDragEnd}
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
