const LIBRARY_ACTIVITY_KEY = "library_activity_timestamp";

// lấy timestamp
function getActivityData() {
  return JSON.parse(localStorage.getItem(LIBRARY_ACTIVITY_KEY)) || {};
}

// tracker ghi lại timestamp hoạt động
function trackActivityItem(itemId) {
  if (!itemId) return;

  try {
    const data = getActivityData();
    data[itemId] = Date.now();
    localStorage.setItem(LIBRARY_ACTIVITY_KEY, JSON.stringify(data));
  } catch (error) {
    console.log("Không thể ghi lại track của item: ", error);
  }
}

const activityTracker = {
  getActivityData,
  trackActivityItem,
};

export default activityTracker;
