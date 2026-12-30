import { useEffect, useState } from "react";
import axios from "axios";
import RoleLayout from "./RoleLayout";

export default function LabLayout() {

  const [badgeCount, setBadgeCount] = useState(0);

  const API = "http://localhost:4000";

  useEffect(() => {
    fetchCounts();
  }, []);

  const fetchCounts = async () => {

    try {

      const res = await axios.get(`${API}/labtest/dashboarddata`);

      const pending = res.data.stats.pending || 0;
      const active = res.data.stats.active || 0;

      setBadgeCount(pending + active);

    } catch (err) {

      console.error("Error fetching badge count", err);

    }

  };

  const sections = [
    {
      title: "Laboratory",
      items: [
        { label: "Dashboard", path: "/lab/dashboard", icon: "ti-layout-dashboard" },
        { label: "Test Requests", path: "/lab/tests", icon: "ti-flask", badge: badgeCount },
        { label: "Add Result", path: "/lab/results/new", icon: "ti-circle-plus" },
        { label: "Test Results", path: "/lab/results", icon: "ti-file-check" },
        { label: "Patients", path: "/lab/patients", icon: "ti-user-heart" },
      ],
    },
    {
      title: "Inventory",
      items: [
        { label: "Reagents & Stock", path: "/lab/stock", icon: "ti-package" },
        { label: "Equipment", path: "/lab/equipment", icon: "ti-device-analytics" },
      ],
    },
    {
      title: "Reports",
      items: [
        { label: "Lab Reports", path: "/lab/reports", icon: "ti-report" },
        { label: "Notifications", path: "/lab/notifications", icon: "ti-bell" },
        { label: "Settings", path: "/lab/settings", icon: "ti-settings" },
      ],
    },
  ];

  return <RoleLayout sections={sections} />;
}