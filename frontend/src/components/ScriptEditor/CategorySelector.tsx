import { VIDEO_CATEGORIES } from '../../../../shared/constants';
import { VideoCategory } from '../../../../shared/types';

interface CategorySelectorProps {
    onSelectCategory: (category: VideoCategory) => void;
}

export default function CategorySelector({ onSelectCategory }: CategorySelectorProps) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {VIDEO_CATEGORIES.map((category) => (
                <button
                    key={category.id}
                    onClick={() => onSelectCategory(category)}
                    className="group relative card p-6 hover:shadow-lg hover:border-primary/50 transition-all duration-300 text-left"
                >
                    <div className="flex flex-col h-full">
                        <div className="text-4xl mb-4 group-hover:scale-110 transition-transform">
                            {category.icon}
                        </div>

                        <h3 className="text-lg font-semibold mb-2 group-hover:text-primary transition-colors">
                            {category.name}
                        </h3>

                        <p className="text-sm text-muted-foreground mb-4 flex-1">
                            {category.description}
                        </p>

                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span className="bg-muted px-2 py-1 rounded">
                                {category.defaultTone}
                            </span>
                            <span>
                                ~{Math.floor(category.recommendedDuration / 60)} min
                            </span>
                        </div>
                    </div>

                    <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg pointer-events-none" />
                </button>
            ))}
        </div>
    );
}
