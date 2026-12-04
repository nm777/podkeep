import { useRef } from 'react';

export function useListReorder<T>(items: T[], onReorder: (items: T[]) => void) {
    const draggedIndex = useRef<number | null>(null);

    const move = (from: number, to: number) => {
        if (from === to || to < 0 || to >= items.length) return;

        const nextItems = [...items];
        const [item] = nextItems.splice(from, 1);
        nextItems.splice(to, 0, item);
        onReorder(nextItems);
    };

    const handleDragStart = (index: number) => {
        draggedIndex.current = index;
    };

    const handleDragEnd = () => {
        draggedIndex.current = null;
    };

    const drop = (index: number) => {
        if (draggedIndex.current !== null) {
            move(draggedIndex.current, index);
        }
        handleDragEnd();
    };

    const handleDragOver = (event: React.DragEvent) => {
        if (draggedIndex.current !== null) event.preventDefault();
    };

    const handleDrop = (event: React.DragEvent, index: number) => {
        if (draggedIndex.current === null) return;

        event.preventDefault();
        drop(index);
    };

    const handleTouchEnd = (event: React.TouchEvent) => {
        const touch = event.changedTouches[0];
        const target = document.elementFromPoint(touch.clientX, touch.clientY)?.closest<HTMLElement>('[data-reorder-index]');
        const index = Number(target?.dataset.reorderIndex);

        if (Number.isInteger(index)) {
            drop(index);
        } else {
            handleDragEnd();
        }
    };

    return { move, handleDragStart, handleDragEnd, handleDragOver, handleDrop, handleTouchEnd };
}
