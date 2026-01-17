import React, { useEffect, useState } from 'react';
import { getFinancialNews, NewsItem } from '../services/geminiService';
import { useLanguage } from '../contexts/LanguageContext';
import { RefreshCw, ExternalLink, Newspaper, Clock, ArrowRight, PlusCircle } from 'lucide-react';

const NewsPage: React.FC = () => {
  const { t, language } = useLanguage();
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [page, setPage] = useState<number>(1);

  const fetchNews = async (reset: boolean = true) => {
    if (reset) {
      setLoading(true);
      setPage(1);
    } else {
      setLoadingMore(true);
    }

    const currentPage = reset ? 1 : page + 1;
    const data = await getFinancialNews(language, currentPage);
    
    if (reset) {
      setNews(data);
      setLastUpdated(new Date());
      setLoading(false);
    } else {
      setNews(prev => [...prev, ...data]);
      setPage(currentPage);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchNews(true);
  }, [language]); // Re-fetch when language changes

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 bg-slate-900 p-6 rounded-xl border border-slate-800">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Newspaper className="text-indigo-400" /> {t('news_title')}
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            {t('news_desc')}
          </p>
          {lastUpdated && (
            <div className="flex items-center gap-2 mt-2 text-xs text-slate-500 font-mono">
              <Clock size={12} /> {t('news_last_updated')}: {lastUpdated.toLocaleTimeString()}
            </div>
          )}
        </div>
        
        <button 
          onClick={() => fetchNews(true)}
          disabled={loading || loadingMore}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-slate-300 text-sm font-medium transition-all disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          {loading ? t('news_fetch_loading') : 'Refresh'}
        </button>
      </div>

      {loading ? (
         // Grid Skeleton Loader
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl p-6 h-64 animate-pulse flex flex-col justify-between">
                 <div>
                   <div className="h-4 bg-slate-800 rounded w-1/3 mb-4"></div>
                   <div className="h-6 bg-slate-800 rounded w-full mb-2"></div>
                   <div className="h-6 bg-slate-800 rounded w-2/3 mb-4"></div>
                   <div className="h-4 bg-slate-800 rounded w-full"></div>
                 </div>
                 <div className="h-10 bg-slate-800 rounded w-full"></div>
              </div>
            ))}
         </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {news.map((item) => (
              <div 
                key={item.id} 
                className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-indigo-500/50 hover:shadow-lg hover:shadow-indigo-900/10 transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-400 bg-indigo-950/30 px-2 py-1 rounded">
                      {item.source}
                    </span>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock size={10} /> {item.timeAgo}
                    </span>
                  </div>
                  
                  <h3 className="text-lg font-bold text-slate-100 mb-2 leading-tight group-hover:text-indigo-300 transition-colors">
                    {item.title}
                  </h3>
                  
                  <p className="text-sm text-slate-400 mb-4 line-clamp-3">
                    {item.summary}
                  </p>
                </div>

                <a 
                  href={item.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="mt-4 flex items-center justify-center gap-2 w-full py-2.5 bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white rounded-lg text-sm font-medium transition-all group-hover:border-indigo-500/0 border border-slate-700"
                >
                  {t('news_read_full')} <ExternalLink size={14} />
                </a>
              </div>
            ))}
          </div>

          {/* Load More Button */}
          {news.length > 0 && (
            <div className="mt-8 flex justify-center">
              <button
                onClick={() => fetchNews(false)}
                disabled={loadingMore}
                className="flex items-center gap-2 px-6 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-full text-white font-medium transition-all disabled:opacity-50 hover:shadow-lg hover:shadow-indigo-900/20"
              >
                {loadingMore ? (
                  <RefreshCw size={18} className="animate-spin" />
                ) : (
                  <PlusCircle size={18} />
                )}
                {loadingMore ? t('news_fetch_loading') : t('news_load_more')}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default NewsPage;