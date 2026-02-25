import React, { useState, useEffect, useCallback } from 'react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell } from 'recharts';
import { Coffee, DollarSign, ShoppingCart, TrendingUp } from 'lucide-react';
import _ from 'lodash';

const CoffeeDashboard = () => {
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [loadTime, setLoadTime] = useState(0);
  const [isCached, setIsCached] = useState(false);
  const [metrics, setMetrics] = useState({
    totalRevenue: 0,
    totalTransactions: 0,
    avgTransaction: 0,
    topCoffee: ''
  });

  const API_BASE_URL = 'http://localhost:8000';
  const COLORS = ['#8B4513', '#D2691E', '#CD853F', '#DEB887', '#F4A460', '#E07B39', '#B8733A', '#A0522D'];

  const calculateMetrics = useCallback((data) => {
    const totalRev = _.sumBy(data, 'money');
    const totalTrans = data.length;
    const avgTrans = totalRev / totalTrans;
    const coffeeGroups = _.groupBy(data, 'coffee_name');
    const topCoffee = _.maxBy(Object.keys(coffeeGroups), key => coffeeGroups[key].length) || '';

    setMetrics({
      totalRevenue: totalRev,
      totalTransactions: totalTrans,
      avgTransaction: avgTrans,
      topCoffee: topCoffee
    });
  }, []);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const startTime = performance.now();
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/entries/all-optimized`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      const endTime = performance.now();
      const loadTimeMs = (endTime - startTime).toFixed(0);
      
      setLoadTime(loadTimeMs);
      setIsCached(result.cached || false);
      
      if (result.entries && result.entries.length > 0) {
        setData(result.entries);
        calculateMetrics(result.entries);
        console.log(`✅ Loaded ${result.entries.length} entries in ${loadTimeMs}ms ${result.cached ? '(from cache)' : '(from database)'}`);
      } else {
        setError('No data available. Please add some coffee entries first.');
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setError(`Failed to load data: ${err.message}. Make sure the backend is running on port 8000.`);
    } finally {
      setIsLoading(false);
    }
  }, [API_BASE_URL, calculateMetrics]);

  useEffect(() => {
    fetchData();
    
    const interval = setInterval(() => {
      fetchData();
    }, 6000000);
    
    return () => clearInterval(interval);
  }, [fetchData]);

  const getCoffeeFrequency = () => {
    const grouped = _.groupBy(data, 'coffee_name');
    return _.map(grouped, (rows, name) => ({
      name,
      count: rows.length
    }));
  };

  const getDailySales = () => {
    const grouped = _.groupBy(data, 'Date');
    const dailyData = _.map(grouped, (rows, date) => ({
      date,
      revenue: _.sumBy(rows, 'money'),
      sortDate: new Date(date).getTime()
    }));

    const sorted = _.orderBy(dailyData, 'sortDate', 'asc');

    return sorted.map(item => ({
      ...item,
      displayDate: new Date(item.sortDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }));
  };

  const getHourlySales = () => {
    const grouped = _.groupBy(data, 'hour_of_day');
    const hourlyData = _.map(grouped, (rows, hour) => ({
      hour: `${hour}:00`,
      sales: _.sumBy(rows, 'money'),
      hourNum: parseInt(hour)
    }));
    return _.orderBy(hourlyData, 'hourNum');
  };

  const getWeekdaySales = () => {
    const sampleWeekday = data[0]?.Weekday || data[0]?.weekday || '';
    console.log('Sample weekday value:', sampleWeekday);

    const grouped = _.groupBy(data, row => {
      const weekday = row.Weekday || row.weekday;
      return weekday ? weekday.trim() : 'Unknown';
    });

    console.log('Weekday grouped keys:', Object.keys(grouped));

    const weekdayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const weekdayMap = {
      'Mon': 'Monday', 'Tue': 'Tuesday', 'Wed': 'Wednesday',
      'Thu': 'Thursday', 'Fri': 'Friday', 'Sat': 'Saturday', 'Sun': 'Sunday',
      'Monday': 'Monday', 'Tuesday': 'Tuesday', 'Wednesday': 'Wednesday',
      'Thursday': 'Thursday', 'Friday': 'Friday', 'Saturday': 'Saturday', 'Sunday': 'Sunday'
    };

    const actualKeys = Object.keys(grouped);

    return weekdayOrder.map(day => {
      let dayData = [];
      actualKeys.forEach(key => {
        if (weekdayMap[key] === day) {
          dayData = grouped[key];
        }
      });

      const totalSales = _.sumBy(dayData, row => {
        const money = parseFloat(row.money);
        return isNaN(money) ? 0 : money;
      });

      console.log(`${day}: ${dayData.length} transactions, ${totalSales.toFixed(2)}`);

      return {
        day,
        sales: totalSales
      };
    });
  };

  const getTopCoffees = () => {
    const grouped = _.groupBy(data, row => {
      const coffeeName = row.coffee_name || row.Coffee_name || row.Coffee_Name;
      return coffeeName ? coffeeName.trim() : 'Unknown';
    });

    const coffeeRev = _.map(grouped, (rows, name) => ({
      name,
      revenue: _.sumBy(rows, row => {
        const money = parseFloat(row.money);
        return isNaN(money) ? 0 : money;
      })
    }));

    const sorted = _.orderBy(coffeeRev, 'revenue', 'desc').slice(0, 8);
    console.log('Top coffees:', sorted);
    return sorted;
  };

  const getCoffeeRevenue = () => {
    const grouped = _.groupBy(data, 'coffee_name');
    const coffeeRev = _.map(grouped, (rows, name) => ({
      name,
      value: _.sumBy(rows, 'money')
    }));
    return _.orderBy(coffeeRev, 'value', 'desc');
  };

  const getSalesByTimeOfDay = () => {
    const grouped = _.groupBy(data, 'Time_of_Day');
    return _.map(grouped, (rows, timeOfDay) => ({
      timeOfDay: timeOfDay || 'Unknown',
      sales: _.sumBy(rows, 'money')
    }));
  };

  const getCoffeeByTimeOfDay = () => {
      // Group by coffee name and time of day
      const grouped = _.groupBy(data, row => {
        const coffeeName = (row.coffee_name || '').trim();
        const timeOfDay = (row.Time_of_Day || row.time_of_day || '').trim();
        return `${coffeeName}|||${timeOfDay}`; // Use delimiter to combine
      });
      
      // Transform into format for grouped bar chart
      const chartData = {};
      
      Object.keys(grouped).forEach(key => {
        const [coffeeName, timeOfDay] = key.split('|||');
        if (!coffeeName || !timeOfDay) return;
        
        if (!chartData[coffeeName]) {
          chartData[coffeeName] = {
            coffee: coffeeName,
            Morning: 0,
            Afternoon: 0,
            Night: 0
          };
        }
        
        chartData[coffeeName][timeOfDay] = grouped[key].length;
      });
      
      const result = Object.values(chartData);
      console.log('Coffee by Time of Day:', result);
      return result;
    };

  const getCumulativeRevenue = () => {
    // Group by date and sum revenue
    const grouped = _.groupBy(data, 'Date');
    const dailyData = _.map(grouped, (rows, date) => ({
      date,
      revenue: _.sumBy(rows, row => parseFloat(row.money) || 0)
    }));
    
    // Sort by date
    const sorted = _.orderBy(dailyData, 'date');
    
    // Calculate cumulative revenue
    let cumulative = 0;
    const cumulativeData = sorted.map(item => {
      cumulative += item.revenue;
      return {
        date: item.date,
        cumulative: cumulative
      };
    });
    
    console.log('Cumulative Revenue:', cumulativeData.slice(0, 5));
    return cumulativeData;
  };

  const getRevenueHeatmapData = () => {
    // Define day and hour orders
    const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const hours = Array.from({ length: 24 }, (_, i) => i); // 0-23

    // Create a map to store revenue by day and hour
    const revenueMap = {};

    // Initialize the map with all combinations
    dayOrder.forEach(day => {
      revenueMap[day] = {};
      hours.forEach(hour => {
        revenueMap[day][hour] = 0;
      });
    });

    // Map abbreviated weekday names to full names
    const weekdayMap = {
      'Mon': 'Monday', 'Tue': 'Tuesday', 'Wed': 'Wednesday',
      'Thu': 'Thursday', 'Fri': 'Friday', 'Sat': 'Saturday', 'Sun': 'Sunday',
      'Monday': 'Monday', 'Tuesday': 'Tuesday', 'Wednesday': 'Wednesday',
      'Thursday': 'Thursday', 'Friday': 'Friday', 'Saturday': 'Saturday', 'Sunday': 'Sunday'
    };

    // Populate the map with actual data
    data.forEach(row => {
      const weekdayRaw = row.Weekday || row.weekday;
      const weekday = weekdayMap[weekdayRaw?.trim()] || null;
      const hour = parseInt(row.hour_of_day);
      const money = parseFloat(row.money);

      if (weekday && !isNaN(hour) && !isNaN(money)) {
        revenueMap[weekday][hour] += money;
      }
    });

    // Convert to array format for the heatmap
    const heatmapData = [];

    dayOrder.forEach(day => {
      hours.forEach(hour => {
        heatmapData.push({
          day: day,
          hour: `${hour}:00`,
          hourNum: hour,
          revenue: revenueMap[day][hour],
          // Normalize for color intensity (you can adjust the scale)
          intensity: revenueMap[day][hour]
        });
      });
    });

    console.log('Heatmap data sample:', heatmapData.slice(0, 5));
    return heatmapData;
  };

  // Helper function to get color based on revenue intensity
  const getHeatmapColor = (revenue, maxRevenue) => {
    if (revenue === 0) return '#1c1917'; // stone-900 for no revenue

    const intensity = revenue / maxRevenue;

    // Color scale from light to dark amber/orange
    if (intensity < 0.2) return '#fed7aa'; // amber-200
    if (intensity < 0.4) return '#fdba74'; // amber-300
    if (intensity < 0.6) return '#fb923c'; // amber-400
    if (intensity < 0.8) return '#f97316'; // orange-500
    return '#ea580c'; // orange-600
  };

 // Add this function inside your CoffeeDashboard component
  // Place it with your other data processing functions

  const getWeekOverWeekGrowth = () => {
    // Group data by date
    const grouped = _.groupBy(data, 'Date');
    
    // Calculate daily revenue
    const dailyRevenue = _.map(grouped, (rows, date) => ({
      date,
      revenue: _.sumBy(rows, row => parseFloat(row.money) || 0)
    }));
    
    // Sort by date
    const sorted = _.orderBy(dailyRevenue, 'date');
    
    if (sorted.length === 0) return [];
    
    // Parse dates and group by week
    const weeklyData = {};
    
    sorted.forEach(item => {
      const date = new Date(item.date);
      
      // Get the week number (ISO week)
      const startOfYear = new Date(date.getFullYear(), 0, 1);
      const days = Math.floor((date - startOfYear) / (24 * 60 * 60 * 1000));
      const weekNumber = Math.ceil((days + startOfYear.getDay() + 1) / 7);
      
      const weekKey = `${date.getFullYear()}-W${weekNumber}`;
      
      if (!weeklyData[weekKey]) {
        weeklyData[weekKey] = {
          weekKey,
          year: date.getFullYear(),
          week: weekNumber,
          revenue: 0,
          startDate: null,
          endDate: null
        };
      }
      
      weeklyData[weekKey].revenue += item.revenue;
      
      // Track start and end dates
      if (!weeklyData[weekKey].startDate || date < new Date(weeklyData[weekKey].startDate)) {
        weeklyData[weekKey].startDate = item.date;
      }
      if (!weeklyData[weekKey].endDate || date > new Date(weeklyData[weekKey].endDate)) {
        weeklyData[weekKey].endDate = item.date;
      }
    });
    
    // Convert to array and sort
    const weeklyArray = Object.values(weeklyData);
    const sortedWeekly = _.orderBy(weeklyArray, ['year', 'week']);
    
    // Calculate week-over-week growth
    const growthData = sortedWeekly.map((week, index) => {
      let growthRate = 0;
      let growthAmount = 0;
      
      if (index > 0) {
        const previousWeek = sortedWeekly[index - 1];
        growthAmount = week.revenue - previousWeek.revenue;
        growthRate = previousWeek.revenue > 0 
          ? ((growthAmount / previousWeek.revenue) * 100) 
          : 0;
      }
      
      return {
        weekLabel: `Week ${week.week}`,
        weekKey: week.weekKey,
        dateRange: `${week.startDate} to ${week.endDate}`,
        revenue: week.revenue,
        growthRate: growthRate,
        growthAmount: growthAmount,
        isPositive: growthRate >= 0
      };
    });
    
    console.log('Week-over-Week Growth Data:', growthData);
    return growthData;
  };

  // Helper function to format growth percentage
  const formatGrowthRate = (rate) => {
    const sign = rate >= 0 ? '+' : '';
    return `${sign}${rate.toFixed(1)}%`;
  };

  // Helper function to get growth color
  const getGrowthColor = (rate) => {
    if (rate > 10) return '#22c55e'; // green-500 - strong growth
    if (rate > 0) return '#86efac'; // green-300 - positive growth
    if (rate === 0) return '#fbbf24'; // amber-400 - no change
    if (rate > -10) return '#fb923c'; // orange-400 - slight decline
    return '#ef4444'; // red-500 - significant decline
  };


  const getTransactionSizeDistribution = () => {
    // Define price ranges (buckets)
    const priceRanges = [
      { min: 0, max: 3, label: '$0-3', category: 'Budget' },
      { min: 3, max: 5, label: '$3-5', category: 'Standard' },
      { min: 5, max: 7, label: '$5-7', category: 'Premium' },
      { min: 7, max: 10, label: '$7-10', category: 'Specialty' },
      { min: 10, max: 15, label: '$10-15', category: 'Luxury' },
      { min: 15, max: Infinity, label: '$15+', category: 'Ultra Premium' }
    ];
    
    // Initialize distribution object
    const distribution = priceRanges.map(range => ({
      ...range,
      count: 0,
      totalRevenue: 0,
      transactions: []
    }));
    
    // Categorize each transaction
    data.forEach(row => {
      const amount = parseFloat(row.money);
      if (isNaN(amount) || amount <= 0) return;
      
      // Find the appropriate bucket
      const bucket = distribution.find(range => 
        amount >= range.min && amount < range.max
      );
      
      if (bucket) {
        bucket.count++;
        bucket.totalRevenue += amount;
        bucket.transactions.push({
          amount,
          coffee: row.coffee_name,
          date: row.Date,
          time: row.Time_of_Day
        });
      }
    });
    
    // Calculate percentages and averages
    const totalTransactions = distribution.reduce((sum, bucket) => sum + bucket.count, 0);
    const totalRevenue = distribution.reduce((sum, bucket) => sum + bucket.totalRevenue, 0);
    
    const enrichedDistribution = distribution.map(bucket => ({
      ...bucket,
      percentage: totalTransactions > 0 ? (bucket.count / totalTransactions) * 100 : 0,
      revenuePercentage: totalRevenue > 0 ? (bucket.totalRevenue / totalRevenue) * 100 : 0,
      avgTransaction: bucket.count > 0 ? bucket.totalRevenue / bucket.count : 0
    }));
    
    console.log('Transaction Distribution:', enrichedDistribution);
    return enrichedDistribution;
  };

  // Get summary statistics
  const getTransactionStats = () => {
    const amounts = data.map(row => parseFloat(row.money)).filter(amount => !isNaN(amount) && amount > 0);
    
    if (amounts.length === 0) {
      return {
        min: 0,
        max: 0,
        avg: 0,
        median: 0,
        mode: 0
      };
    }
    
    const sorted = _.sortBy(amounts);
    const sum = _.sum(amounts);
    
    // Calculate median
    const mid = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 === 0 
      ? (sorted[mid - 1] + sorted[mid]) / 2 
      : sorted[mid];
    
    // Calculate mode (most common price)
    const frequency = _.countBy(amounts.map(a => a.toFixed(2)));
    const mode = parseFloat(_.maxBy(Object.keys(frequency), key => frequency[key]) || 0);
    
    return {
      min: _.min(amounts),
      max: _.max(amounts),
      avg: sum / amounts.length,
      median: median,
      mode: mode,
      total: amounts.length
    };
  };

  // Add this function inside your CoffeeDashboard component
  // Place it with your other data processing functions

  const getRollingAverageRevenue = () => {
    // Group by date and calculate daily revenue
    const grouped = _.groupBy(data, 'Date');
    const dailyRevenue = _.map(grouped, (rows, date) => ({
      date,
      revenue: _.sumBy(rows, row => parseFloat(row.money) || 0),
      transactions: rows.length
    }));
    
    // Sort by date
    const sorted = _.orderBy(dailyRevenue, 'date');
    
    if (sorted.length === 0) return [];
    
    // Calculate different rolling averages
    const calculateRollingAvg = (dataArray, windowSize) => {
      return dataArray.map((item, index) => {
        const start = Math.max(0, index - windowSize + 1);
        const window = dataArray.slice(start, index + 1);
        const avg = _.meanBy(window, 'revenue');
        return avg;
      });
    };
    
    // Calculate 3-day, 7-day, and 14-day moving averages
    const ma3 = calculateRollingAvg(sorted, 3);
    const ma7 = calculateRollingAvg(sorted, 7);
    const ma14 = calculateRollingAvg(sorted, 14);
    
    // Combine all data
    const rollingData = sorted.map((item, index) => ({
      date: item.date,
      actualRevenue: item.revenue,
      transactions: item.transactions,
      ma3: ma3[index],
      ma7: ma7[index],
      ma14: ma14[index],
      // Calculate volatility (standard deviation from 7-day average)
      volatility: index >= 6 ? calculateVolatility(sorted.slice(Math.max(0, index - 6), index + 1)) : 0
    }));
    
    console.log('Rolling Average Data:', rollingData.slice(-10));
    return rollingData;
  };

  // Helper function to calculate volatility
  const calculateVolatility = (dataWindow) => {
    const revenues = dataWindow.map(d => d.revenue);
    const mean = _.mean(revenues);
    const squaredDiffs = revenues.map(rev => Math.pow(rev - mean, 2));
    const variance = _.mean(squaredDiffs);
    const stdDev = Math.sqrt(variance);
    return stdDev;
  };

  // Get trend direction
    const getTrendDirection = () => {
      const rollingData = getRollingAverageRevenue();
      if (rollingData.length < 14) return { direction: 'neutral', strength: 0, change: 0 };
      
      const recent = rollingData.slice(-14);
      const firstWeek = _.meanBy(recent.slice(0, 7), 'ma7');
      const secondWeek = _.meanBy(recent.slice(7, 14), 'ma7');
      
      // Handle case where firstWeek is 0 or undefined
      if (!firstWeek || firstWeek === 0) return { direction: 'neutral', strength: 0, change: 0 };
      
      const change = ((secondWeek - firstWeek) / firstWeek) * 100;
      
      let direction = 'neutral';
      let strength = Math.abs(change);
      
      if (change > 5) direction = 'strong-up';
      else if (change > 2) direction = 'up';
      else if (change < -5) direction = 'strong-down';
      else if (change < -2) direction = 'down';
      
      return { direction, strength, change };
    };

  // Get noise vs trend ratio
  const getNoiseRatio = () => {
    const rollingData = getRollingAverageRevenue();
    if (rollingData.length < 7) return 0;
    
    const recent = rollingData.slice(-30); // Last 30 days
    const avgVolatility = _.meanBy(recent, 'volatility');
    const avgRevenue = _.meanBy(recent, 'actualRevenue');
    
    // Noise ratio: how much daily revenue deviates from average
    const noiseRatio = avgRevenue > 0 ? (avgVolatility / avgRevenue) * 100 : 0;
    
    return noiseRatio;
  };

  // Helper to get segment color
  const getSegmentColor = (category) => {
    const colors = {
      'Budget': '#fdba74',        // amber-300
      'Standard': '#fb923c',      // orange-400
      'Premium': '#f97316',       // orange-500
      'Specialty': '#ea580c',     // orange-600
      'Luxury': '#c2410c',        // orange-700
      'Ultra Premium': '#9a3412'  // orange-800
    };
    return colors[category] || '#f59e0b';
  };

  // Get customer segment insights
  const getCustomerSegments = () => {
    const distribution = getTransactionSizeDistribution();
    
    const segments = {
      budget: distribution.filter(d => d.category === 'Budget').reduce((sum, d) => sum + d.count, 0),
      standard: distribution.filter(d => d.category === 'Standard' || d.category === 'Premium').reduce((sum, d) => sum + d.count, 0),
      premium: distribution.filter(d => ['Specialty', 'Luxury', 'Ultra Premium'].includes(d.category)).reduce((sum, d) => sum + d.count, 0)
    };
    
    const total = segments.budget + segments.standard + segments.premium;
    
    return {
      budget: { count: segments.budget, percentage: total > 0 ? (segments.budget / total) * 100 : 0 },
      standard: { count: segments.standard, percentage: total > 0 ? (segments.standard / total) * 100 : 0 },
      premium: { count: segments.premium, percentage: total > 0 ? (segments.premium / total) * 100 : 0 }
    };
  };

// Add this function inside your CoffeeDashboard component
// Place it with your other data processing functions

const getPeakHoursAnalysis = () => {
  // Group by hour
  const grouped = _.groupBy(data, 'hour_of_day');
  
  // Calculate metrics for each hour
  const hourlyMetrics = _.map(grouped, (rows, hour) => {
    const hourNum = parseInt(hour);
    const transactions = rows.length;
    const revenue = _.sumBy(rows, row => parseFloat(row.money) || 0);
    const avgTransaction = transactions > 0 ? revenue / transactions : 0;
    
    // Get actual time period from data (don't assume)
    const timeOfDayValues = rows.map(r => r.Time_of_Day || r.time_of_day).filter(Boolean);
    const period = timeOfDayValues.length > 0 ? timeOfDayValues[0] : 'Unknown';
    
    return {
      hour: hourNum,
      hourLabel: `${hourNum}:00`,
      hourRange: `${hourNum}:00 - ${hourNum}:59`,
      transactions,
      revenue,
      avgTransaction,
      period,
      transactionPercentage: 0,
      revenuePercentage: 0
    };
  });
  
  // Calculate percentages
  const totalTransactions = _.sumBy(hourlyMetrics, 'transactions');
  const totalRevenue = _.sumBy(hourlyMetrics, 'revenue');
  
  const enrichedMetrics = hourlyMetrics.map(item => ({
    ...item,
    transactionPercentage: totalTransactions > 0 ? (item.transactions / totalTransactions) * 100 : 0,
    revenuePercentage: totalRevenue > 0 ? (item.revenue / totalRevenue) * 100 : 0
  }));
  
  // Sort by transactions (descending)
  const sorted = _.orderBy(enrichedMetrics, 'transactions', 'desc');
  
  console.log('Peak Hours Analysis:', sorted.slice(0, 10));
  return sorted;
};

// Get top N busiest hours
const getTopBusiestHours = (limit = 5) => {
  return getPeakHoursAnalysis().slice(0, limit);
};

// Get bottom N slowest hours (with transactions)
const getSlowestHours = (limit = 5) => {
  const withTransactions = getPeakHoursAnalysis().filter(h => h.transactions > 0);
  return _.orderBy(withTransactions, 'transactions', 'asc').slice(0, limit);
};

// Get peak hours by time period
const getPeakHoursByPeriod = () => {
  const allHours = getPeakHoursAnalysis();
  
  const periods = ['Morning', 'Afternoon', 'Evening', 'Night'];
  
  return periods.map(period => {
    const periodHours = allHours.filter(h => h.period === period);
    const totalTransactions = _.sumBy(periodHours, 'transactions');
    const totalRevenue = _.sumBy(periodHours, 'revenue');
    const peakHour = _.maxBy(periodHours, 'transactions');
    
    return {
      period,
      totalTransactions,
      totalRevenue,
      avgTransactions: periodHours.length > 0 ? totalTransactions / periodHours.length : 0,
      peakHour: peakHour ? peakHour.hourLabel : 'N/A',
      peakHourTransactions: peakHour ? peakHour.transactions : 0
    };
  });
};

// Helper to get color based on traffic intensity
const getTrafficColor = (transactions, maxTransactions) => {
  const intensity = maxTransactions > 0 ? transactions / maxTransactions : 0;
  
  if (intensity >= 0.8) return '#22c55e'; // green-500 - Peak
  if (intensity >= 0.6) return '#84cc16'; // lime-500 - Very Busy
  if (intensity >= 0.4) return '#fbbf24'; // amber-400 - Busy
  if (intensity >= 0.2) return '#fb923c'; // orange-400 - Moderate
  return '#78350f'; // brown - Slow
};

// Get traffic classification
const getTrafficLevel = (transactions, maxTransactions) => {
  const intensity = maxTransactions > 0 ? transactions / maxTransactions : 0;
  
  if (intensity >= 0.8) return 'Peak Hour';
  if (intensity >= 0.6) return 'Very Busy';
  if (intensity >= 0.4) return 'Busy';
  if (intensity >= 0.2) return 'Moderate';
  return 'Slow';
};

// Get staffing recommendations
const getStaffingRecommendations = () => {
  const topHours = getTopBusiestHours(5);
  const maxTransactions = topHours[0]?.transactions || 0;
  
  return topHours.map(hour => {
    let staffNeeded = 1;
    let recommendation = '';
    
    if (hour.transactions >= maxTransactions * 0.8) {
      staffNeeded = 3;
      recommendation = 'Full team needed';
    } else if (hour.transactions >= maxTransactions * 0.6) {
      staffNeeded = 2;
      recommendation = '2 staff members';
    } else {
      staffNeeded = 1;
      recommendation = 'Single staff sufficient';
    }
    
    return {
      ...hour,
      staffNeeded,
      recommendation
    };
  });
};



  const MetricCard = ({ icon: Icon, title, value, subtitle }) => (
    <div className="bg-gradient-to-br from-amber-900/30 to-amber-950/30 backdrop-blur-sm border border-amber-700/30 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all duration-300">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-amber-300/70 text-sm font-medium">{title}</p>
          <h3 className="text-3xl font-bold text-amber-100 mt-2">{value}</h3>
          {subtitle && <p className="text-amber-400/60 text-xs mt-1">{subtitle}</p>}
        </div>
        <div className="bg-amber-700/20 p-3 rounded-lg">
          <Icon className="w-8 h-8 text-amber-400" />
        </div>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-stone-900 via-amber-950 to-stone-900 flex items-center justify-center">
        <div className="text-amber-400 text-xl">Loading data...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-900 via-amber-950 to-stone-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Coffee className="w-10 h-10 text-amber-400" />
            <h1 className="text-4xl font-bold text-amber-100">Coffee Sales Dashboard</h1>
          </div>
          <p className="text-amber-300/60">Comprehensive sales analytics (Charts 1-5)</p>
        </div>

        {/* Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <MetricCard
            icon={DollarSign}
            title="Total Revenue"
            value={`$${metrics.totalRevenue.toFixed(2)}`}
          />
          <MetricCard
            icon={ShoppingCart}
            title="Total Transactions"
            value={metrics.totalTransactions.toLocaleString()}
          />
          <MetricCard
            icon={TrendingUp}
            title="Avg Transaction"
            value={`$${metrics.avgTransaction.toFixed(2)}`}
          />
          <MetricCard
            icon={Coffee}
            title="Top Seller"
            value={metrics.topCoffee}
            subtitle="Most popular"
          />
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart 1: Coffee Type Frequency */}
          <div className="bg-gradient-to-br from-amber-900/20 to-amber-950/20 backdrop-blur-sm border border-amber-700/30 rounded-xl p-6 shadow-lg">
            <h3 className="text-xl font-semibold text-amber-100 mb-4">Coffee Type Frequency</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={getCoffeeFrequency()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#78350f" />
                <XAxis dataKey="name" stroke="#d97706" tick={{ fill: '#fbbf24' }} angle={-45} textAnchor="end" height={100} />
                <YAxis stroke="#d97706" tick={{ fill: '#fbbf24' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#451a03', border: '1px solid #78350f', borderRadius: '8px' }}
                  labelStyle={{ color: '#fbbf24' }}
                />
                <Bar dataKey="count" fill="#f59e0b" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Chart 2: Daily Sales Trend */}
          <div className="bg-gradient-to-br from-amber-900/20 to-amber-950/20 backdrop-blur-sm border border-amber-700/30 rounded-xl p-6 shadow-lg">
            <h3 className="text-xl font-semibold text-amber-100 mb-4">Daily Sales Trend</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={getDailySales()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#78350f" />
                <XAxis
                  dataKey="displayDate"
                  stroke="#d97706"
                  tick={{ fill: '#fbbf24', fontSize: 11 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  interval="preserveStartEnd"
                  minTickGap={30}
                />
                <YAxis stroke="#d97706" tick={{ fill: '#fbbf24' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#451a03', border: '1px solid #78350f', borderRadius: '8px' }}
                  labelStyle={{ color: '#fbbf24' }}
                  formatter={(value) => [`$${value.toFixed(2)}`, 'Revenue']}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 6, fill: '#f59e0b' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Chart 3: Hourly Sales */}
          <div className="bg-gradient-to-br from-amber-900/20 to-amber-950/20 backdrop-blur-sm border border-amber-700/30 rounded-xl p-6 shadow-lg">
            <h3 className="text-xl font-semibold text-amber-100 mb-4">Total Sales by Hour of Day</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={getHourlySales()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#78350f" />
                <XAxis dataKey="hour" stroke="#d97706" tick={{ fill: '#fbbf24' }} />
                <YAxis stroke="#d97706" tick={{ fill: '#fbbf24' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#451a03', border: '1px solid #78350f', borderRadius: '8px' }}
                  labelStyle={{ color: '#fbbf24' }}
                />
                <Bar dataKey="sales" fill="#f59e0b" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Chart 4: Weekday Sales */}
          <div className="bg-gradient-to-br from-amber-900/20 to-amber-950/20 backdrop-blur-sm border border-amber-700/30 rounded-xl p-6 shadow-lg">
            <h3 className="text-xl font-semibold text-amber-100 mb-4">Total Sales by Weekday</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={getWeekdaySales()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#78350f" />
                <XAxis dataKey="day" stroke="#d97706" tick={{ fill: '#fbbf24' }} angle={-45} textAnchor="end" height={80} />
                <YAxis stroke="#d97706" tick={{ fill: '#fbbf24' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#451a03', border: '1px solid #78350f', borderRadius: '8px' }}
                  labelStyle={{ color: '#fbbf24' }}
                  formatter={(value) => [`$${value.toFixed(2)}`, 'Sales']}
                />
                <Bar dataKey="sales" fill="#d97706" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Chart 5: Top Selling Coffees by Revenue */}
          <div className="bg-gradient-to-br from-amber-900/20 to-amber-950/20 backdrop-blur-sm border border-amber-700/30 rounded-xl p-6 shadow-lg lg:col-span-2">
            <h3 className="text-xl font-semibold text-amber-100 mb-4">Top Selling Coffees by Total Revenue</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={getTopCoffees()} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#78350f" />
                <XAxis type="number" stroke="#d97706" tick={{ fill: '#fbbf24' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="#d97706"
                  tick={{ fill: '#fbbf24' }}
                  width={150}
                  interval={0}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#451a03', border: '1px solid #78350f', borderRadius: '8px' }}
                  labelStyle={{ color: '#fbbf24' }}
                  formatter={(value) => [`$${value.toFixed(2)}`, 'Revenue']}
                />
                <Bar dataKey="revenue" radius={[0, 8, 8, 0]}>
                  {getTopCoffees().map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue Share by Coffee (Pie Chart) */}
        <div className="bg-gradient-to-br from-amber-900/20 to-amber-950/20 backdrop-blur-sm border border-amber-700/30 rounded-xl p-6 shadow-lg">
          <h3 className="text-xl font-semibold text-amber-100 mb-4">Revenue Share by Coffee Type</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={getCoffeeRevenue()}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                dataKey="value"
                label={(entry) => entry.name}
              >
                {getCoffeeRevenue().map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: '#451a03', border: '1px solid #78350f', borderRadius: '8px' }}
                labelStyle={{ color: '#fbbf24' }}
                formatter={(value) => [`$${value.toFixed(2)}`, 'Revenue']}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

         {/* Sales by Time of Day */}
          <div className="bg-gradient-to-br from-amber-900/20 to-amber-950/20 backdrop-blur-sm border border-amber-700/30 rounded-xl p-6 shadow-lg">
            <h3 className="text-xl font-semibold text-amber-100 mb-4">Sales by Time of Day</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={getSalesByTimeOfDay()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#78350f" />
                <XAxis dataKey="timeOfDay" stroke="#d97706" tick={{fill: '#fbbf24'}} />
                <YAxis stroke="#d97706" tick={{fill: '#fbbf24'}} />
                <Tooltip 
                  contentStyle={{backgroundColor: '#451a03', border: '1px solid #78350f', borderRadius: '8px'}}
                  labelStyle={{color: '#fbbf24'}}
                />
                <Bar dataKey="sales" fill="#b45309" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Coffee Type Preference by Time of Day */}
          <div className="bg-gradient-to-br from-amber-900/20 to-amber-950/20 backdrop-blur-sm border border-amber-700/30 rounded-xl p-6 shadow-lg lg:col-span-2">
            <h3 className="text-xl font-semibold text-amber-100 mb-4">Coffee Type Preference by Time of Day</h3>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={getCoffeeByTimeOfDay()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#78350f" />
                <XAxis 
                  dataKey="coffee" 
                  stroke="#d97706" 
                  tick={{fill: '#fbbf24'}} 
                  angle={-45} 
                  textAnchor="end" 
                  height={100}
                  interval={0}
                />
                <YAxis stroke="#d97706" tick={{fill: '#fbbf24'}} />
                <Tooltip 
                  contentStyle={{backgroundColor: '#451a03', border: '1px solid #78350f', borderRadius: '8px'}}
                  labelStyle={{color: '#fbbf24'}}
                />
                <Legend 
                  wrapperStyle={{color: '#fbbf24'}}
                  iconType="circle"
                  align="right"
                  verticalAlign="top"
                  layout="vertical"
                />
                <Bar dataKey="Morning" fill="#8B4513" radius={[8, 8, 0, 0]} />
                <Bar dataKey="Afternoon" fill="#D2691E" radius={[8, 8, 0, 0]} />
                <Bar dataKey="Night" fill="#CD853F" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Cumulative Revenue Growth Over Time */}
          <div className="bg-gradient-to-br from-amber-900/20 to-amber-950/20 backdrop-blur-sm border border-amber-700/30 rounded-xl p-6 shadow-lg lg:col-span-2">
            <h3 className="text-xl font-semibold text-amber-100 mb-4">Cumulative Revenue Growth Over Time</h3>
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={getCumulativeRevenue()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#78350f" />
                <XAxis 
                  dataKey="date" 
                  stroke="#d97706" 
                  tick={{fill: '#fbbf24'}} 
                  angle={-45} 
                  textAnchor="end" 
                  height={100}
                />
                <YAxis 
                  stroke="#d97706" 
                  tick={{fill: '#fbbf24'}}
                  tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                />
                <Tooltip 
                  contentStyle={{backgroundColor: '#451a03', border: '1px solid #78350f', borderRadius: '8px'}}
                  labelStyle={{color: '#fbbf24'}}
                  formatter={(value) => [`$${value.toFixed(2)}`, 'Cumulative Revenue']}
                />
                <Line 
                  type="monotone" 
                  dataKey="cumulative" 
                  stroke="#92400e" 
                  strokeWidth={3} 
                  dot={{fill: '#b45309', r: 4}} 
                  activeDot={{r: 6, fill: '#d97706'}}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>


        {/* Revenue Heatmap - Day x Hour */}
        <div className="bg-gradient-to-br from-amber-900/20 to-amber-950/20 backdrop-blur-sm border border-amber-700/30 rounded-xl p-6 shadow-lg lg:col-span-2">
          <h3 className="text-xl font-semibold text-amber-100 mb-4">Revenue Heatmap (Day × Hour)</h3>
          <p className="text-amber-300/60 text-sm mb-4">Darker colors indicate higher revenue periods</p>

          <div className="overflow-x-auto">
            <div className="min-w-[800px]">
              {/* Hour Labels */}
              <div className="flex mb-2">
                <div className="w-24"></div> {/* Spacer for day labels */}
                {Array.from({ length: 24 }, (_, i) => (
                  <div
                    key={i}
                    className="flex-1 text-center text-xs text-amber-300/70 font-medium"
                  >
                    {i}
                  </div>
                ))}
              </div>

              {/* Heatmap Grid */}
              <div className="space-y-1">
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => {
                  const dayData = getRevenueHeatmapData().filter(d => d.day === day);
                  const maxRevenue = Math.max(...getRevenueHeatmapData().map(d => d.revenue));

                  return (
                    <div key={day} className="flex items-center gap-2">
                      {/* Day Label */}
                      <div className="w-24 text-sm text-amber-200 font-medium text-right pr-2">
                        {day.slice(0, 3)}
                      </div>

                      {/* Hour Cells */}
                      <div className="flex flex-1 gap-1">
                        {dayData.map((cell, idx) => (
                          <div
                            key={idx}
                            className="flex-1 aspect-square rounded transition-all duration-200 hover:scale-110 hover:ring-2 hover:ring-amber-400 cursor-pointer group relative"
                            style={{
                              backgroundColor: getHeatmapColor(cell.revenue, maxRevenue)
                            }}
                            title={`${day} ${cell.hour}: $${cell.revenue.toFixed(2)}`}
                          >
                            {/* Tooltip on Hover */}
                            <div className="absolute hidden group-hover:block bg-stone-900 text-amber-100 text-xs px-2 py-1 rounded shadow-lg -top-8 left-1/2 transform -translate-x-1/2 whitespace-nowrap z-10 border border-amber-700/30">
                              ${cell.revenue.toFixed(2)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Color Legend */}
              <div className="mt-6 flex items-center justify-center gap-4">
                <span className="text-xs text-amber-300/60">Low Revenue</span>
                <div className="flex gap-1">
                  {['#1c1917', '#fed7aa', '#fdba74', '#fb923c', '#f97316', '#ea580c'].map((color, idx) => (
                    <div
                      key={idx}
                      className="w-8 h-4 rounded"
                      style={{ backgroundColor: color }}
                    ></div>
                  ))}
                </div>
                <span className="text-xs text-amber-300/60">High Revenue</span>
              </div>
            </div>
          </div>
        </div>



          {/* Week-over-Week Growth Chart */}
          <div className="bg-gradient-to-br from-amber-900/20 to-amber-950/20 backdrop-blur-sm border border-amber-700/30 rounded-xl p-6 shadow-lg lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xl font-semibold text-amber-100">Week-over-Week Growth</h3>
                <p className="text-amber-300/60 text-sm mt-1">Track revenue growth and business health</p>
              </div>
              {/* Summary Stats */}
              {getWeekOverWeekGrowth().length > 1 && (
                <div className="text-right">
                  <p className="text-amber-300/70 text-xs">Latest Week</p>
                  <p className={`text-2xl font-bold ${
                    getWeekOverWeekGrowth()[getWeekOverWeekGrowth().length - 1].isPositive 
                      ? 'text-green-400' 
                      : 'text-red-400'
                  }`}>
                    {formatGrowthRate(getWeekOverWeekGrowth()[getWeekOverWeekGrowth().length - 1].growthRate)}
                  </p>
                </div>
              )}
            </div>
            
            {/* Dual Chart: Revenue + Growth Rate */}
            <div className="space-y-6">
              {/* Revenue Bar Chart */}
              <div>
                <p className="text-amber-200 text-sm mb-2 font-medium">Weekly Revenue</p>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={getWeekOverWeekGrowth()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#78350f" />
                    <XAxis 
                      dataKey="weekLabel" 
                      stroke="#d97706" 
                      tick={{fill: '#fbbf24'}} 
                      angle={-45} 
                      textAnchor="end" 
                      height={80}
                    />
                    <YAxis 
                      stroke="#d97706" 
                      tick={{fill: '#fbbf24'}}
                      tickFormatter={(value) => `$${(value / 1000).toFixed(1)}k`}
                    />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: '#451a03', 
                        border: '1px solid #78350f', 
                        borderRadius: '8px'
                      }}
                      labelStyle={{color: '#fbbf24'}}
                      formatter={(value) => [`$${value.toFixed(2)}`, 'Revenue']}
                    />
                    <Bar dataKey="revenue" fill="#f59e0b" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Growth Rate Line Chart */}
              <div>
                <p className="text-amber-200 text-sm mb-2 font-medium">Growth Rate (%)</p>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={getWeekOverWeekGrowth()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#78350f" />
                    <XAxis 
                      dataKey="weekLabel" 
                      stroke="#d97706" 
                      tick={{fill: '#fbbf24'}} 
                      angle={-45} 
                      textAnchor="end" 
                      height={80}
                    />
                    <YAxis 
                      stroke="#d97706" 
                      tick={{fill: '#fbbf24'}}
                      tickFormatter={(value) => `${value.toFixed(0)}%`}
                    />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: '#451a03', 
                        border: '1px solid #78350f', 
                        borderRadius: '8px'
                      }}
                      labelStyle={{color: '#fbbf24'}}
                      formatter={(value, name, props) => [
                        formatGrowthRate(value),
                        'Growth Rate'
                      ]}
                    />
                    {/* Reference line at 0% */}
                    <Line 
                      type="monotone" 
                      dataKey="growthRate" 
                      stroke="#22c55e" 
                      strokeWidth={3} 
                      dot={(props) => {
                        const { cx, cy, payload } = props;
                        return (
                          <circle 
                            cx={cx} 
                            cy={cy} 
                            r={5} 
                            fill={getGrowthColor(payload.growthRate)}
                            stroke="#1c1917"
                            strokeWidth={2}
                          />
                        );
                      }}
                      activeDot={{ r: 7 }}
                    />
                    {/* Zero line reference */}
                    <Line 
                      type="monotone" 
                      dataKey={() => 0} 
                      stroke="#78350f" 
                      strokeWidth={2} 
                      strokeDasharray="5 5" 
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Weekly Details Table */}
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-amber-700/30">
                      <th className="text-left text-amber-200 font-medium py-2 px-3">Week</th>
                      <th className="text-right text-amber-200 font-medium py-2 px-3">Revenue</th>
                      <th className="text-right text-amber-200 font-medium py-2 px-3">Growth</th>
                      <th className="text-right text-amber-200 font-medium py-2 px-3">Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getWeekOverWeekGrowth().slice(-6).reverse().map((week, idx) => (
                      <tr 
                        key={idx} 
                        className="border-b border-amber-700/10 hover:bg-amber-900/10 transition-colors"
                      >
                        <td className="py-2 px-3 text-amber-100 text-xs">
                          <div>{week.weekLabel}</div>
                          <div className="text-amber-400/60 text-[10px]">{week.dateRange}</div>
                        </td>
                        <td className="text-right py-2 px-3 text-amber-100 font-medium">
                          ${week.revenue.toFixed(2)}
                        </td>
                        <td className="text-right py-2 px-3">
                          <span 
                            className={`font-bold ${
                              week.growthRate > 0 ? 'text-green-400' : 
                              week.growthRate < 0 ? 'text-red-400' : 
                              'text-amber-400'
                            }`}
                          >
                            {idx === getWeekOverWeekGrowth().slice(-6).length - 1 
                              ? '-' 
                              : formatGrowthRate(week.growthRate)
                            }
                          </span>
                        </td>
                        <td className="text-right py-2 px-3">
                          <span 
                            className={`text-xs ${
                              week.growthAmount > 0 ? 'text-green-400' : 
                              week.growthAmount < 0 ? 'text-red-400' : 
                              'text-amber-400'
                            }`}
                          >
                            {idx === getWeekOverWeekGrowth().slice(-6).length - 1 
                              ? '-' 
                              : `${week.growthAmount >= 0 ? '+' : ''}$${week.growthAmount.toFixed(2)}`
                            }
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Growth Indicators Legend */}
              <div className="flex items-center justify-center gap-4 pt-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{backgroundColor: '#22c55e'}}></div>
                  <span className="text-xs text-amber-300/60">Strong Growth (&gt;10%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{backgroundColor: '#86efac'}}></div>
                  <span className="text-xs text-amber-300/60">Positive (0-10%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{backgroundColor: '#fb923c'}}></div>
                  <span className="text-xs text-amber-300/60">Slight Decline (0 to -10%)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{backgroundColor: '#ef4444'}}></div>
                  <span className="text-xs text-amber-300/60">Significant Decline (&lt;-10%)</span>
                </div>
              </div>
            </div>
          </div>

         {/* Transaction Size Distribution */}
          <div className="bg-gradient-to-br from-amber-900/20 to-amber-950/20 backdrop-blur-sm border border-amber-700/30 rounded-xl p-6 shadow-lg lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xl font-semibold text-amber-100">Transaction Size Distribution</h3>
                <p className="text-amber-300/60 text-sm mt-1">Understanding customer spending patterns</p>
              </div>
              {/* Quick Stats */}
              <div className="text-right">
                <p className="text-amber-300/70 text-xs">Avg Transaction</p>
                <p className="text-2xl font-bold text-amber-100">
                  ${getTransactionStats().avg.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left: Histogram */}
              <div className="lg:col-span-2">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={getTransactionSizeDistribution()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#78350f" />
                    <XAxis 
                      dataKey="label" 
                      stroke="#d97706" 
                      tick={{fill: '#fbbf24', fontSize: 12}} 
                    />
                    <YAxis 
                      stroke="#d97706" 
                      tick={{fill: '#fbbf24'}}
                      label={{ value: 'Number of Transactions', angle: -90, position: 'insideLeft', fill: '#fbbf24', fontSize: 12 }}
                    />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: '#451a03', 
                        border: '1px solid #78350f', 
                        borderRadius: '8px'
                      }}
                      labelStyle={{color: '#fbbf24'}}
                      formatter={(value, name, props) => {
                        const item = props.payload;
                        return [
                          <div key="tooltip">
                            <div>Transactions: {item.count}</div>
                            <div>Revenue: ${item.totalRevenue.toFixed(2)}</div>
                            <div>Avg: ${item.avgTransaction.toFixed(2)}</div>
                            <div className="text-xs text-amber-400/70 mt-1">
                              {item.percentage.toFixed(1)}% of all transactions
                            </div>
                          </div>,
                          ''
                        ];
                      }}
                    />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                      {getTransactionSizeDistribution().map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={getSegmentColor(entry.category)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>

                {/* Statistics Summary */}
                <div className="grid grid-cols-4 gap-3 mt-4">
                  <div className="bg-stone-800/50 rounded-lg p-3 border border-amber-700/20">
                    <p className="text-amber-300/60 text-xs">Minimum</p>
                    <p className="text-amber-100 font-bold text-lg">${getTransactionStats().min.toFixed(2)}</p>
                  </div>
                  <div className="bg-stone-800/50 rounded-lg p-3 border border-amber-700/20">
                    <p className="text-amber-300/60 text-xs">Median</p>
                    <p className="text-amber-100 font-bold text-lg">${getTransactionStats().median.toFixed(2)}</p>
                  </div>
                  <div className="bg-stone-800/50 rounded-lg p-3 border border-amber-700/20">
                    <p className="text-amber-300/60 text-xs">Mode</p>
                    <p className="text-amber-100 font-bold text-lg">${getTransactionStats().mode.toFixed(2)}</p>
                  </div>
                  <div className="bg-stone-800/50 rounded-lg p-3 border border-amber-700/20">
                    <p className="text-amber-300/60 text-xs">Maximum</p>
                    <p className="text-amber-100 font-bold text-lg">${getTransactionStats().max.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              {/* Right: Customer Segments & Details */}
              <div className="space-y-4">
                {/* Customer Segments Pie Chart */}
                <div className="bg-stone-800/30 rounded-lg p-4 border border-amber-700/20">
                  <h4 className="text-amber-200 font-medium mb-3 text-sm">Customer Segments</h4>
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Budget Buyers', value: getCustomerSegments().budget.count, color: '#fdba74' },
                          { name: 'Standard Customers', value: getCustomerSegments().standard.count, color: '#f97316' },
                          { name: 'Premium Buyers', value: getCustomerSegments().premium.count, color: '#9a3412' }
                        ]}
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={70}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {[
                          { name: 'Budget', value: getCustomerSegments().budget.count, color: '#fdba74' },
                          { name: 'Standard', value: getCustomerSegments().standard.count, color: '#f97316' },
                          { name: 'Premium', value: getCustomerSegments().premium.count, color: '#9a3412' }
                        ].map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: '#451a03', 
                          border: '1px solid #78350f', 
                          borderRadius: '8px',
                          fontSize: '12px'
                        }}
                        formatter={(value, name) => [value, name]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  
                  {/* Segment Percentages */}
                  <div className="space-y-2 mt-3">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{backgroundColor: '#fdba74'}}></div>
                        <span className="text-amber-200">Budget ($0-3)</span>
                      </div>
                      <span className="text-amber-100 font-medium">
                        {getCustomerSegments().budget.percentage.toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{backgroundColor: '#f97316'}}></div>
                        <span className="text-amber-200">Standard ($3-7)</span>
                      </div>
                      <span className="text-amber-100 font-medium">
                        {getCustomerSegments().standard.percentage.toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{backgroundColor: '#9a3412'}}></div>
                        <span className="text-amber-200">Premium ($7+)</span>
                      </div>
                      <span className="text-amber-100 font-medium">
                        {getCustomerSegments().premium.percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Price Range Details */}
                <div className="bg-stone-800/30 rounded-lg p-4 border border-amber-700/20">
                  <h4 className="text-amber-200 font-medium mb-3 text-sm">Revenue by Range</h4>
                  <div className="space-y-2">
                    {getTransactionSizeDistribution().map((range, idx) => (
                      range.count > 0 && (
                        <div key={idx} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-amber-200">{range.label}</span>
                            <span className="text-amber-100 font-medium">
                              ${range.totalRevenue.toFixed(0)}
                            </span>
                          </div>
                          <div className="w-full bg-stone-700/50 rounded-full h-1.5">
                            <div 
                              className="h-1.5 rounded-full transition-all duration-500"
                              style={{
                                width: `${range.revenuePercentage}%`,
                                backgroundColor: getSegmentColor(range.category)
                              }}
                            ></div>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-amber-400/60">
                            <span>{range.count} orders</span>
                            <span>{range.revenuePercentage.toFixed(1)}%</span>
                          </div>
                        </div>
                      )
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Insights Section */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Most Common */}
              <div className="bg-gradient-to-br from-amber-800/20 to-amber-900/20 rounded-lg p-4 border border-amber-600/20">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2 h-2 rounded-full bg-green-400"></div>
                  <h5 className="text-amber-200 font-medium text-sm">Most Common Range</h5>
                </div>
                <p className="text-2xl font-bold text-amber-100">
                  {_.maxBy(getTransactionSizeDistribution(), 'count')?.label || 'N/A'}
                </p>
                <p className="text-amber-300/60 text-xs mt-1">
                  {_.maxBy(getTransactionSizeDistribution(), 'count')?.count || 0} transactions
                </p>
              </div>

              {/* Highest Revenue */}
              <div className="bg-gradient-to-br from-orange-800/20 to-orange-900/20 rounded-lg p-4 border border-orange-600/20">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2 h-2 rounded-full bg-orange-400"></div>
                  <h5 className="text-amber-200 font-medium text-sm">Highest Revenue Range</h5>
                </div>
                <p className="text-2xl font-bold text-amber-100">
                  {_.maxBy(getTransactionSizeDistribution(), 'totalRevenue')?.label || 'N/A'}
                </p>
                <p className="text-amber-300/60 text-xs mt-1">
                  ${_.maxBy(getTransactionSizeDistribution(), 'totalRevenue')?.totalRevenue.toFixed(2) || 0} total
                </p>
              </div>

              {/* Average Order Value */}
              <div className="bg-gradient-to-br from-amber-700/20 to-amber-800/20 rounded-lg p-4 border border-amber-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2 h-2 rounded-full bg-amber-400"></div>
                  <h5 className="text-amber-200 font-medium text-sm">Typical Customer</h5>
                </div>
                <p className="text-2xl font-bold text-amber-100">
                  {getCustomerSegments().budget.percentage > 50 ? 'Budget' :
                  getCustomerSegments().premium.percentage > 40 ? 'Premium' : 'Standard'}
                </p>
                <p className="text-amber-300/60 text-xs mt-1">
                  Primary customer segment
                </p>
              </div>
            </div>
          </div>

    

          {/* Rolling Average Revenue - Trends vs Noise */}
          <div className="bg-gradient-to-br from-amber-900/20 to-amber-950/20 backdrop-blur-sm border border-amber-700/30 rounded-xl p-6 shadow-lg lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xl font-semibold text-amber-100">Rolling Average Revenue</h3>
                <p className="text-amber-300/60 text-sm mt-1">Identify real trends and filter out daily noise</p>
              </div>
              
              {/* Trend Indicator */}
              <div className="text-right">
                <p className="text-amber-300/70 text-xs mb-1">Current Trend</p>
                <div className="flex items-center gap-2">
                  {getTrendDirection().direction === 'strong-up' && (
                    <div className="flex items-center gap-1 bg-green-900/30 px-3 py-1 rounded-full border border-green-600/30">
                      <div className="text-green-400 text-lg">↗</div>
                      <span className="text-green-400 font-bold text-sm">Strong Growth</span>
                    </div>
                  )}
                  {getTrendDirection().direction === 'up' && (
                    <div className="flex items-center gap-1 bg-green-900/20 px-3 py-1 rounded-full border border-green-600/20">
                      <div className="text-green-300 text-lg">↗</div>
                      <span className="text-green-300 font-bold text-sm">Growing</span>
                    </div>
                  )}
                  {getTrendDirection().direction === 'neutral' && (
                    <div className="flex items-center gap-1 bg-amber-900/20 px-3 py-1 rounded-full border border-amber-600/20">
                      <div className="text-amber-400 text-lg">→</div>
                      <span className="text-amber-400 font-bold text-sm">Stable</span>
                    </div>
                  )}
                  {getTrendDirection().direction === 'down' && (
                    <div className="flex items-center gap-1 bg-orange-900/20 px-3 py-1 rounded-full border border-orange-600/20">
                      <div className="text-orange-400 text-lg">↘</div>
                      <span className="text-orange-400 font-bold text-sm">Declining</span>
                    </div>
                  )}
                  {getTrendDirection().direction === 'strong-down' && (
                    <div className="flex items-center gap-1 bg-red-900/30 px-3 py-1 rounded-full border border-red-600/30">
                      <div className="text-red-400 text-lg">↘</div>
                      <span className="text-red-400 font-bold text-sm">Sharp Decline</span>
                    </div>
                  )}
                </div>
                <p className="text-xs text-amber-400/60 mt-1">
                  {getTrendDirection().change >= 0 ? '+' : ''}{getTrendDirection().change.toFixed(1)}% (2 weeks)
                </p>
              </div>
            </div>

            {/* Main Chart */}
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={getRollingAverageRevenue()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#78350f" />
                <XAxis 
                  dataKey="date" 
                  stroke="#d97706" 
                  tick={{fill: '#fbbf24', fontSize: 11}} 
                  angle={-45} 
                  textAnchor="end" 
                  height={100}
                />
                <YAxis 
                  stroke="#d97706" 
                  tick={{fill: '#fbbf24'}}
                  tickFormatter={(value) => `$${(value / 1000).toFixed(1)}k`}
                />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: '#451a03', 
                    border: '1px solid #78350f', 
                    borderRadius: '8px'
                  }}
                  labelStyle={{color: '#fbbf24'}}
                  formatter={(value, name) => {
                    const labels = {
                      actualRevenue: 'Actual Revenue',
                      ma3: '3-Day Average',
                      ma7: '7-Day Average',
                      ma14: '14-Day Average'
                    };
                    return [`$${value?.toFixed(2) || 0}`, labels[name] || name];
                  }}
                />
                <Legend 
                  wrapperStyle={{paddingTop: '20px'}}
                  iconType="line"
                />
                
                {/* Actual daily revenue - thin, noisy line */}
                <Line 
                  type="monotone" 
                  dataKey="actualRevenue" 
                  stroke="#78350f" 
                  strokeWidth={1} 
                  dot={false}
                  name="Actual Revenue"
                  strokeOpacity={0.3}
                />
                
                {/* 3-day moving average - short-term trend */}
                <Line 
                  type="monotone" 
                  dataKey="ma3" 
                  stroke="#fbbf24" 
                  strokeWidth={2} 
                  dot={false}
                  name="3-Day Average"
                  strokeDasharray="5 5"
                />
                
                {/* 7-day moving average - medium-term trend */}
                <Line 
                  type="monotone" 
                  dataKey="ma7" 
                  stroke="#f97316" 
                  strokeWidth={3} 
                  dot={false}
                  name="7-Day Average"
                />
                
                {/* 14-day moving average - long-term trend */}
                <Line 
                  type="monotone" 
                  dataKey="ma14" 
                  stroke="#ea580c" 
                  strokeWidth={4} 
                  dot={false}
                  name="14-Day Average"
                />
              </LineChart>
            </ResponsiveContainer>

            {/* Analysis Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
              {/* Noise Level */}
              <div className="bg-stone-800/40 rounded-lg p-4 border border-amber-700/20">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="text-amber-200 text-sm font-medium">Volatility</h5>
                  <div className={`w-2 h-2 rounded-full ${
                    getNoiseRatio() < 15 ? 'bg-green-400' : 
                    getNoiseRatio() < 30 ? 'bg-amber-400' : 
                    'bg-red-400'
                  }`}></div>
                </div>
                <p className="text-2xl font-bold text-amber-100">
                  {getNoiseRatio().toFixed(1)}%
                </p>
                <p className="text-xs text-amber-400/60 mt-1">
                  {getNoiseRatio() < 15 ? 'Low - Predictable' : 
                  getNoiseRatio() < 30 ? 'Moderate' : 
                  'High - Unstable'}
                </p>
              </div>

              {/* 7-Day Trend */}
              <div className="bg-stone-800/40 rounded-lg p-4 border border-amber-700/20">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="text-amber-200 text-sm font-medium">7-Day Avg</h5>
                  <div className="text-lg">📊</div>
                </div>
                <p className="text-2xl font-bold text-amber-100">
                  ${getRollingAverageRevenue().length > 0 
                    ? getRollingAverageRevenue()[getRollingAverageRevenue().length - 1]?.ma7.toFixed(2) 
                    : '0.00'}
                </p>
                <p className="text-xs text-amber-400/60 mt-1">Current week trend</p>
              </div>

              {/* 14-Day Trend */}
              <div className="bg-stone-800/40 rounded-lg p-4 border border-amber-700/20">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="text-amber-200 text-sm font-medium">14-Day Avg</h5>
                  <div className="text-lg">📈</div>
                </div>
                <p className="text-2xl font-bold text-amber-100">
                  ${getRollingAverageRevenue().length > 0 
                    ? getRollingAverageRevenue()[getRollingAverageRevenue().length - 1]?.ma14.toFixed(2) 
                    : '0.00'}
                </p>
                <p className="text-xs text-amber-400/60 mt-1">Long-term trend</p>
              </div>

              {/* Consistency Score */}
              <div className="bg-stone-800/40 rounded-lg p-4 border border-amber-700/20">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="text-amber-200 text-sm font-medium">Consistency</h5>
                  <div className="text-lg">
                    {100 - Math.min(getNoiseRatio(), 100) > 70 ? '✅' : 
                    100 - Math.min(getNoiseRatio(), 100) > 50 ? '⚠️' : '❌'}
                  </div>
                </div>
                <p className="text-2xl font-bold text-amber-100">
                  {Math.max(0, 100 - Math.min(getNoiseRatio(), 100)).toFixed(0)}%
                </p>
                <p className="text-xs text-amber-400/60 mt-1">Revenue stability</p>
              </div>
            </div>

            {/* Interpretation Guide */}
            <div className="mt-6 bg-amber-900/10 rounded-lg p-4 border border-amber-700/20">
              <h5 className="text-amber-200 font-medium text-sm mb-3">📖 How to Read This Chart</h5>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-amber-300/80">
                <div>
                  <span className="font-semibold text-amber-200">• Gray thin line:</span> Daily actual revenue (noisy, ignore for trends)
                </div>
                <div>
                  <span className="font-semibold text-amber-200">• Yellow dashed line:</span> 3-day average (short-term changes)
                </div>
                <div>
                  <span className="font-semibold text-amber-200">• Orange line:</span> 7-day average (weekly trend, most useful)
                </div>
                <div>
                  <span className="font-semibold text-amber-200">• Dark orange thick line:</span> 14-day average (overall direction)
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-amber-700/20 text-xs text-amber-300/70">
                <span className="font-semibold text-amber-200">💡 Tip:</span> Focus on the 7-day and 14-day lines to understand your real business trend. 
                Daily fluctuations are normal and often misleading.
              </div>
            </div>
          </div>

          {/* Peak Hours Analysis */}
          <div className="bg-gradient-to-br from-amber-900/20 to-amber-950/20 backdrop-blur-sm border border-amber-700/30 rounded-xl p-6 shadow-lg lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xl font-semibold text-amber-100">Peak Hours Analysis</h3>
                <p className="text-amber-300/60 text-sm mt-1">Top 5 busiest hours by transaction count</p>
              </div>
              
              {/* Peak Hour Badge */}
              {getTopBusiestHours(1).length > 0 && (
                <div className="text-right">
                  <p className="text-amber-300/70 text-xs mb-1">Peak Hour</p>
                  <div className="bg-green-900/30 px-4 py-2 rounded-lg border border-green-600/30">
                    <p className="text-2xl font-bold text-green-400">
                      {getTopBusiestHours(1)[0].hourLabel}
                    </p>
                    <p className="text-xs text-green-300/70 mt-1">
                      {getTopBusiestHours(1)[0].transactions} transactions
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left: Top 5 Busiest Hours */}
              <div className="lg:col-span-2 space-y-6">
                {/* Horizontal Bar Chart */}
                <div>
                  <h4 className="text-amber-200 font-medium text-sm mb-3">Top 5 Busiest Hours</h4>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={getTopBusiestHours(5)} layout="vertical" margin={{ left: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#78350f" />
                      <XAxis 
                        type="number" 
                        stroke="#d97706" 
                        tick={{fill: '#fbbf24'}}
                        label={{ value: 'Number of Transactions', position: 'bottom', fill: '#fbbf24', fontSize: 12 }}
                      />
                      <YAxis 
                        type="category" 
                        dataKey="hourRange" 
                        stroke="#d97706" 
                        tick={{fill: '#fbbf24'}}
                        width={110}
                      />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: '#451a03', 
                          border: '1px solid #78350f', 
                          borderRadius: '8px'
                        }}
                        labelStyle={{color: '#fbbf24'}}
                        formatter={(value, name, props) => {
                          const item = props.payload;
                          return [
                            <div key="tooltip" className="space-y-1">
                              <div className="font-bold text-green-400">
                                {item.transactions} Transactions
                              </div>
                              <div className="text-amber-300">
                                Revenue: ${item.revenue.toFixed(2)}
                              </div>
                              <div className="text-amber-400/70 text-xs">
                                Avg: ${item.avgTransaction.toFixed(2)}
                              </div>
                              <div className="text-amber-400/70 text-xs">
                                {item.transactionPercentage.toFixed(1)}% of daily traffic
                              </div>
                            </div>,
                            ''
                          ];
                        }}
                      />
                      <Bar dataKey="transactions" radius={[0, 8, 8, 0]}>
                        {getTopBusiestHours(5).map((entry, index) => {
                          const maxTrans = getTopBusiestHours(5)[0]?.transactions || 1;
                          return (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={getTrafficColor(entry.transactions, maxTrans)}
                            />
                          );
                        })}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Bottom 5 Slowest Hours */}
                <div>
                  <h4 className="text-amber-200 font-medium text-sm mb-3">5 Slowest Hours (with activity)</h4>
                  {getSlowestHours(5).length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={getSlowestHours(5)} layout="vertical" margin={{ left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#78350f" />
                        <XAxis 
                          type="number" 
                          stroke="#d97706" 
                          tick={{fill: '#fbbf24', fontSize: 11}}
                        />
                        <YAxis 
                          type="category" 
                          dataKey="hourRange" 
                          stroke="#d97706" 
                          tick={{fill: '#fbbf24', fontSize: 11}}
                          width={110}
                        />
                        <Tooltip 
                          contentStyle={{
                            backgroundColor: '#451a03', 
                            border: '1px solid #78350f', 
                            borderRadius: '8px'
                          }}
                          labelStyle={{color: '#fbbf24'}}
                          formatter={(value, name, props) => [
                            `${props.payload.transactions} transactions`,
                            'Count'
                          ]}
                        />
                        <Bar dataKey="transactions" radius={[0, 8, 8, 0]}>
                          {getSlowestHours(5).map((entry, index) => {
                            const allHours = getPeakHoursAnalysis();
                            const maxTrans = allHours.length > 0 ? allHours[0].transactions : 1;
                            return (
                              <Cell 
                                key={`cell-${index}`} 
                                fill={getTrafficColor(entry.transactions, maxTrans)}
                              />
                            );
                          })}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[200px] flex items-center justify-center text-amber-400/60 text-sm">
                      Not enough data to show slowest hours
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Analysis & Recommendations */}
              <div className="space-y-4">
                {/* Period Breakdown */}
                <div className="bg-stone-800/30 rounded-lg p-4 border border-amber-700/20">
                  <h4 className="text-amber-200 font-medium text-sm mb-3">Traffic by Period</h4>
                  <div className="space-y-3">
                    {getPeakHoursByPeriod().map((period, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-amber-200 text-xs font-medium">
                            {period.period === 'Morning' && '🌅'} 
                            {period.period === 'Afternoon' && '☀️'} 
                            {period.period === 'Evening' && '🌆'} 
                            {period.period === 'Night' && '🌙'} 
                            {' '}{period.period}
                          </span>
                          <span className="text-amber-100 text-xs font-bold">
                            {period.totalTransactions}
                          </span>
                        </div>
                        <div className="w-full bg-stone-700/50 rounded-full h-2">
                          <div 
                            className="h-2 rounded-full transition-all duration-500 bg-gradient-to-r from-amber-500 to-orange-600"
                            style={{
                              width: `${(period.totalTransactions / Math.max(...getPeakHoursByPeriod().map(p => p.totalTransactions))) * 100}%`
                            }}
                          ></div>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-amber-400/60">
                          <span>Peak: {period.peakHour}</span>
                          <span>${period.totalRevenue.toFixed(0)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Staffing Recommendations */}
                <div className="bg-stone-800/30 rounded-lg p-4 border border-amber-700/20">
                  <h4 className="text-amber-200 font-medium text-sm mb-3">
                    👥 Staffing Recommendations
                  </h4>
                  <div className="space-y-2">
                    {getStaffingRecommendations().map((hour, idx) => (
                      <div 
                        key={idx}
                        className="flex items-center justify-between p-2 bg-stone-700/30 rounded-lg"
                      >
                        <div>
                          <p className="text-amber-100 text-xs font-bold">{hour.hourRange}</p>
                          <p className="text-amber-400/70 text-[10px]">{hour.transactions} orders</p>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center gap-1">
                            {Array.from({ length: hour.staffNeeded }).map((_, i) => (
                              <div key={i} className="w-2 h-2 rounded-full bg-green-400"></div>
                            ))}
                          </div>
                          <p className="text-amber-300/80 text-[10px] mt-1">
                            {hour.recommendation}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Traffic Intensity Legend */}
                <div className="bg-stone-800/30 rounded-lg p-4 border border-amber-700/20">
                  <h4 className="text-amber-200 font-medium text-sm mb-3">Traffic Levels</h4>
                  <div className="space-y-2">
                    {[
                      { level: 'Peak Hour', color: '#22c55e', desc: '80-100% capacity' },
                      { level: 'Very Busy', color: '#84cc16', desc: '60-80% capacity' },
                      { level: 'Busy', color: '#fbbf24', desc: '40-60% capacity' },
                      { level: 'Moderate', color: '#fb923c', desc: '20-40% capacity' },
                      { level: 'Slow', color: '#78350f', desc: '<20% capacity' }
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{backgroundColor: item.color}}
                        ></div>
                        <div className="flex-1">
                          <p className="text-amber-200 text-xs">{item.level}</p>
                          <p className="text-amber-400/60 text-[10px]">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Detailed Hourly Breakdown Table */}
            <div className="mt-6">
              <h4 className="text-amber-200 font-medium text-sm mb-3">Complete Hourly Breakdown</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-amber-700/30">
                      <th className="text-left text-amber-200 font-medium py-2 px-3">Hour</th>
                      <th className="text-left text-amber-200 font-medium py-2 px-3">Period</th>
                      <th className="text-right text-amber-200 font-medium py-2 px-3">Transactions</th>
                      <th className="text-right text-amber-200 font-medium py-2 px-3">Revenue</th>
                      <th className="text-right text-amber-200 font-medium py-2 px-3">Avg Order</th>
                      <th className="text-center text-amber-200 font-medium py-2 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getPeakHoursAnalysis().slice(0, 12).map((hour, idx) => {
                      const maxTrans = getPeakHoursAnalysis()[0].transactions;
                      return (
                        <tr 
                          key={idx}
                          className="border-b border-amber-700/10 hover:bg-amber-900/10 transition-colors"
                        >
                          <td className="py-2 px-3 text-amber-100 font-medium">{hour.hourRange}</td>
                          <td className="py-2 px-3 text-amber-300/80">{hour.period}</td>
                          <td className="text-right py-2 px-3 text-amber-100 font-bold">
                            {hour.transactions}
                          </td>
                          <td className="text-right py-2 px-3 text-amber-100">
                            ${hour.revenue.toFixed(2)}
                          </td>
                          <td className="text-right py-2 px-3 text-amber-300/80">
                            ${hour.avgTransaction.toFixed(2)}
                          </td>
                          <td className="text-center py-2 px-3">
                            <span 
                              className="px-2 py-1 rounded text-[10px] font-medium"
                              style={{
                                backgroundColor: `${getTrafficColor(hour.transactions, maxTrans)}20`,
                                color: getTrafficColor(hour.transactions, maxTrans)
                              }}
                            >
                              {getTrafficLevel(hour.transactions, maxTrans)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Action Items */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-green-900/20 to-green-950/20 rounded-lg p-4 border border-green-600/20">
                <div className="flex items-center gap-2 mb-2">
                  <div className="text-xl">⏰</div>
                  <h5 className="text-green-200 font-medium text-sm">Peak Hours</h5>
                </div>
                <p className="text-amber-100 text-xs">
                  Schedule your best staff during {getTopBusiestHours(1)[0]?.hourRange || 'peak hours'} for maximum efficiency
                </p>
              </div>

              <div className="bg-gradient-to-br from-amber-900/20 to-amber-950/20 rounded-lg p-4 border border-amber-600/20">
                <div className="flex items-center gap-2 mb-2">
                  <div className="text-xl">📊</div>
                  <h5 className="text-amber-200 font-medium text-sm">Inventory Planning</h5>
                </div>
                <p className="text-amber-100 text-xs">
                  Stock up before busy periods to avoid running out of popular items
                </p>
              </div>

              <div className="bg-gradient-to-br from-orange-900/20 to-orange-950/20 rounded-lg p-4 border border-orange-600/20">
                <div className="flex items-center gap-2 mb-2">
                  <div className="text-xl">💡</div>
                  <h5 className="text-orange-200 font-medium text-sm">Slow Hours</h5>
                </div>
                <p className="text-amber-100 text-xs">
                  Use {getSlowestHours(1)[0]?.hourRange || 'slow hours'} for prep work, cleaning, and staff breaks
                </p>
              </div>
            </div>
          </div>


        {/* Navigation */}
        <div className="mt-8 text-center">
          <p className="text-amber-300/60 text-sm">
            ✅ Charts 1-5 Complete: Frequency | Daily Sales | Hourly | Weekday | Top Revenue
          </p>
          <p className="text-amber-400 mt-2">Ready for Chart 6: Revenue Share Pie Chart? Say "next"!</p>
        </div>
      </div>
    </div>
  );
};

export default CoffeeDashboard;