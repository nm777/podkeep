import { type FeedItemForm, resequence } from '@/components/feed-item-utils';
import FeedLibraryItemInfo from '@/components/feed-library-item-info';
import SearchInput from '@/components/search-input';
import { Button } from '@/components/ui/button';
import { type LibraryItem } from '@/types';
import { Plus } from 'lucide-react';

interface FeedAddMediaTabProps {
    items: FeedItemForm[];
    feedType: 'static' | 'append';
    availableLibraryItems: LibraryItem[];
    addMediaSearch: string;
    debouncedAddMediaSearch: string;
    onItemsChange: (items: FeedItemForm[]) => void;
    onAddMediaSearchChange: (search: string) => void;
}

export default function FeedAddMediaTab({
    items,
    feedType,
    availableLibraryItems,
    addMediaSearch,
    debouncedAddMediaSearch,
    onItemsChange,
    onAddMediaSearchChange,
}: FeedAddMediaTabProps) {
    if (availableLibraryItems.length === 0) {
        return <p className="py-8 text-center text-sm text-muted-foreground">All library items are already in this feed.</p>;
    }

    const filteredAvailableItems = availableLibraryItems.filter(
        (item) => !debouncedAddMediaSearch || item.title.toLowerCase().includes(debouncedAddMediaSearch.toLowerCase()),
    );

    const addLibraryItem = (libraryItemId: number) => {
        onItemsChange(resequence([...items, { id: Date.now(), library_item_id: libraryItemId, sequence: 0 }], feedType === 'append'));
    };

    return (
        <>
            <SearchInput value={addMediaSearch} onChange={onAddMediaSearchChange} placeholder="Search library..." />

            {filteredAvailableItems.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">No items match your search.</p>
            ) : (
                <div className="divide-y rounded-lg border">
                    {filteredAvailableItems.map((libraryItem) => (
                        <div key={libraryItem.id} className="flex items-center gap-2 px-4 py-3">
                            <FeedLibraryItemInfo item={libraryItem} />
                            <Button variant="ghost" size="sm" onClick={() => addLibraryItem(libraryItem.id)} className="shrink-0">
                                <Plus className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                </div>
            )}
        </>
    );
}
