import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  Calendar,
  ChevronDown,
  ChevronUp,
  Footprints,
  Star,
  X,
  Tag,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import ExhibitCard from '../components/ExhibitCard';
import { useMuseumStore } from '../store/useMuseumStore';
import type { Exhibit } from '../types';

interface DayVisit {
  date: string;
  exhibits: Exhibit[];
  count: number;
}

type TimeRange = 'all' | 'today' | 'week' | 'month' | '7days' | '30days';

const timeRangeOptions: { value: TimeRange; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'today', label: '今天' },
  { value: '7days', label: '近7天' },
  { value: '30days', label: '近30天' },
  { value: 'week', label: '本周' },
  { value: 'month', label: '本月' },
];

export default function RouteMap() {
  const { exhibits, getAllTags } = useMuseumStore();
  const [expandedDate, setExpandedDate] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<TimeRange>('all');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showTagFilter, setShowTagFilter] = useState(false);

  const allTags = getAllTags();

  const getDateRange = (range: TimeRange): { start: string; end: string } | null => {
    if (range === 'all') return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endDate = new Date(today);
    endDate.setHours(23, 59, 59, 999);
    let startDate = new Date(today);

    switch (range) {
      case 'today':
        startDate = new Date(today);
        break;
      case '7days':
        startDate.setDate(today.getDate() - 6);
        break;
      case '30days':
        startDate.setDate(today.getDate() - 29);
        break;
      case 'week':
        const dayOfWeek = today.getDay();
        startDate.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
        break;
      case 'month':
        startDate = new Date(today.getFullYear(), today.getMonth(), 1);
        break;
    }

    const formatDate = (d: Date) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    return { start: formatDate(startDate), end: formatDate(endDate) };
  };

  const filteredExhibits: Exhibit[] = useMemo(() => {
    let result = [...exhibits];

    const dateRange = getDateRange(timeRange);
    if (dateRange) {
      result = result.filter(e => e.visitDate >= dateRange.start && e.visitDate <= dateRange.end);
    }

    if (selectedTags.length > 0) {
      result = result.filter(e => selectedTags.some(tag => e.tags.includes(tag)));
    }

    return result;
  }, [exhibits, timeRange, selectedTags]);

  const dayVisits: DayVisit[] = useMemo(() => {
    const dateMap = new Map<string, Exhibit[]>();

    filteredExhibits.forEach(exhibit => {
      const list = dateMap.get(exhibit.visitDate) || [];
      list.push(exhibit);
      dateMap.set(exhibit.visitDate, list);
    });

    return Array.from(dateMap.entries())
      .map(([date, exs]) => ({
        date,
        exhibits: exs.sort((a, b) => a.visitOrder - b.visitOrder),
        count: exs.length,
      }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredExhibits]);

  const totalVisits = filteredExhibits.length;
  const totalDays = dayVisits.length;
  const hasFilters = timeRange !== 'all' || selectedTags.length > 0;

  const toggleTag = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag)
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  const clearFilters = () => {
    setTimeRange('all');
    setSelectedTags([]);
  };

  const formatDateLabel = (dateStr: string) => {
    const d = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const isToday = d.toDateString() === today.toDateString();
    const isYesterday = d.toDateString() === yesterday.toDateString();

    const month = d.getMonth() + 1;
    const day = d.getDate();
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const weekday = weekdays[d.getDay()];

    if (isToday) return `今天 · ${month}月${day}日 ${weekday}`;
    if (isYesterday) return `昨天 · ${month}月${day}日 ${weekday}`;
    return `${month}月${day}日 ${weekday}`;
  };

  const showEmpty = filteredExhibits.length === 0;

  if (exhibits.length === 0) {
    return (
      <div className="min-h-screen pb-28">
        <PageHeader
          title="我的参观路线"
          subtitle="记录你的博物馆足迹"
          variant="sky"
        />
        <div className="px-4">
          <div className="text-center py-20">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-7xl mb-6"
            >
              🗺️
            </motion.div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">还没有参观记录</h3>
            <p className="text-gray-500 mb-6">
              开始记录你的博物馆之旅吧！
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-28">
      <PageHeader
        title="我的参观路线"
        subtitle={`共参观 ${totalVisits} 件展品 · ${totalDays} 天`}
        variant="sky"
      />

      {/* 筛选区域 */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-4 -mt-2 relative z-10"
      >
        <div className="bg-white rounded-2xl shadow-card p-4 space-y-4">
          {/* 时间范围筛选 */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Calendar size={16} className="text-sky-500" />
              <span className="text-sm font-medium text-gray-700">时间范围</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {timeRangeOptions.map(option => (
                <button
                  key={option.value}
                  onClick={() => setTimeRange(option.value)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                    timeRange === option.value
                      ? 'bg-sky-500 text-white shadow-md'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* 标签筛选 */}
          <div>
            <button
              onClick={() => setShowTagFilter(!showTagFilter)}
              className="flex items-center gap-2 w-full"
            >
              <Tag size={16} className="text-coral-500" />
              <span className="text-sm font-medium text-gray-700">标签筛选</span>
              {selectedTags.length > 0 && (
                <span className="bg-coral-100 text-coral-600 text-xs px-2 py-0.5 rounded-full font-medium">
                  已选 {selectedTags.length}
                </span>
              )}
              {showTagFilter ? (
                <ChevronUp size={16} className="text-gray-400 ml-auto" />
              ) : (
                <ChevronDown size={16} className="text-gray-400 ml-auto" />
              )}
            </button>

            <AnimatePresence>
              {showTagFilter && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="flex flex-wrap gap-2 pt-3">
                    {allTags.map(tag => {
                      const isSelected = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          onClick={() => toggleTag(tag)}
                          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                            isSelected
                              ? 'bg-coral-500 text-white shadow-md'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 清空筛选 */}
          {hasFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex justify-center pt-2 border-t border-gray-100"
            >
              <button
                onClick={clearFilters}
                className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                <X size={14} />
                清空筛选条件
              </button>
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* 数据概览 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-4 mt-4 relative z-10"
      >
        <div className="bg-white rounded-3xl shadow-card p-5 flex justify-around">
          <div className="text-center">
            <div className="w-12 h-12 bg-sky-100 rounded-2xl flex items-center justify-center mx-auto mb-2">
              <Footprints size={22} className="text-sky-600" />
            </div>
            <p className="text-2xl font-bold text-gray-800">{totalVisits}</p>
            <p className="text-xs text-gray-500">总展品</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-coral-100 rounded-2xl flex items-center justify-center mx-auto mb-2">
              <Calendar size={22} className="text-coral-600" />
            </div>
            <p className="text-2xl font-bold text-gray-800">{totalDays}</p>
            <p className="text-xs text-gray-500">参观天数</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center mx-auto mb-2">
              <Star size={22} className="text-amber-600" />
            </div>
            <p className="text-2xl font-bold text-gray-800">
              {Math.max(...dayVisits.map(d => d.count), 0)}
            </p>
            <p className="text-xs text-gray-500">单日最多</p>
          </div>
        </div>
      </motion.div>

      {/* 时间轴路线 */}
      <div className="px-4 mt-6">
        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <MapPin size={18} className="text-sky-500" />
          参观足迹
        </h2>

        {showEmpty ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-12"
          >
            <div className="text-5xl mb-4">🔍</div>
            <h3 className="text-lg font-semibold text-gray-700 mb-2">没有找到匹配的记录</h3>
            <p className="text-gray-500 text-sm mb-4">试试调整筛选条件看看？</p>
            <button
              onClick={clearFilters}
              className="px-4 py-2 bg-sky-500 text-white rounded-full text-sm font-medium hover:bg-sky-600 transition-colors"
            >
              清空筛选条件
            </button>
          </motion.div>
        ) : (
          <div className="space-y-6">
            {dayVisits.map((day, dayIndex) => {
              const isExpanded = expandedDate === day.date || dayIndex === 0;
              const bgColors = ['bg-mint-400', 'bg-coral-400', 'bg-sky-400', 'bg-lavender-400', 'bg-amber-300'];

              return (
                <motion.div
                  key={day.date}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: dayIndex * 0.1 }}
                  className="relative"
                >
                  {/* 日期标题 */}
                  <button
                    onClick={() => setExpandedDate(isExpanded ? null : day.date)}
                    className="w-full flex items-center gap-3 mb-3"
                  >
                    <div className="w-3 h-3 rounded-full bg-sky-400 shadow-lg ring-4 ring-sky-100" />
                    <div className="flex-1 text-left">
                      <span className="font-semibold text-gray-800">
                        {formatDateLabel(day.date)}
                      </span>
                      <span className="text-sm text-gray-400 ml-2">
                        {day.count} 件展品
                      </span>
                    </div>
                    {isExpanded ? (
                      <ChevronUp size={18} className="text-gray-400" />
                    ) : (
                      <ChevronDown size={18} className="text-gray-400" />
                    )}
                  </button>

                  {/* 时间轴连线 */}
                  {isExpanded && (
                    <div className="absolute left-[5px] top-10 bottom-0 w-0.5 bg-gradient-to-b from-sky-300 to-transparent" />
                  )}

                  {/* 展品列表 */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden pl-8"
                      >
                        <div className="space-y-4 pb-2">
                          {day.exhibits.map((exhibit, index) => (
                            <motion.div
                              key={exhibit.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.1 }}
                              className="relative"
                            >
                              {/* 时间轴节点 */}
                              <div className={`absolute -left-5 top-5 w-4 h-4 rounded-full ${bgColors[(dayIndex + index) % bgColors.length]} border-2 border-white shadow`} />

                              <ExhibitCard
                                exhibit={exhibit}
                                index={0}
                                variant="route"
                              />
                            </motion.div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* 拼图地图示意 */}
      {!showEmpty && (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="px-4 mt-8 mb-8"
      >
        <div className="bg-white rounded-3xl shadow-card p-5 overflow-hidden">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span className="text-xl">🧩</span>
            参观拼图
          </h3>

          <div className="grid grid-cols-6 gap-1.5">
            {Array.from({ length: Math.min(24, totalVisits) }).map((_, index) => {
              const exhibitIndex = index % filteredExhibits.length;
              const exhibit = filteredExhibits[exhibitIndex];
              const colors = ['bg-mint-200', 'bg-coral-200', 'bg-sky-200', 'bg-lavender-200', 'bg-amber-200', 'bg-rose-200'];

              return (
                <motion.div
                  key={index}
                  initial={{ scale: 0, rotate: -10 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: 0.4 + index * 0.05, type: 'spring', stiffness: 300 }}
                  className={`aspect-square rounded-lg ${colors[index % colors.length]} flex items-center justify-center text-sm relative`}
                >
                  <span className="text-lg">{index + 1}</span>
                  {exhibit && (
                    <span className="absolute -top-1 -right-1 text-xs">
                      🏺
                    </span>
                  )}
                </motion.div>
              );
            })}
          </div>

          <p className="text-center text-sm text-gray-400 mt-4">
            继续参观，填满你的博物馆拼图吧！🎨
          </p>
        </div>
      </motion.div>
      )}
    </div>
  );
}
