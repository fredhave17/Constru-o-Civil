import * as React from "react";
import * as Location from "expo-location";

export function useLocation() {
  const [permissionStatus, setPermissionStatus] =
    React.useState<Location.PermissionStatus | null>(null);
  const [location, setLocation] =
    React.useState<Location.LocationObject | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const watchRef = React.useRef<Location.Subscription | null>(null);

  async function requestPermission() {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setPermissionStatus(status);
      if (status !== "granted") setError("Permissão negada");
      return status;
    } catch (e: any) {
      setError(e.message);
      return null;
    }
  }

  async function getCurrentLocation(options?: Location.LocationOptions) {
    try {
      const status = permissionStatus ?? (await requestPermission());
      if (status !== "granted") return null;
      const loc = await Location.getCurrentPositionAsync(
        options ?? { accuracy: Location.Accuracy.Highest }
      );
      setLocation(loc);
      return loc;
    } catch (e: any) {
      setError(e.message);
      return null;
    }
  }

  async function startWatch(
    callback?: (loc: Location.LocationObject) => void,
    options?: Location.LocationOptions
  ) {
    const status = permissionStatus ?? (await requestPermission());
    if (status !== "granted") {
      setError("Permissão negada para watch");
      return null;
    }
    // evita múltiplos watchers
    if (watchRef.current) return watchRef.current;

    watchRef.current = await Location.watchPositionAsync(
      options ?? {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 2000,
        distanceInterval: 1,
      },
      (loc) => {
        setLocation(loc);
        callback?.(loc);
      }
    );
    return watchRef.current;
  }

  async function stopWatch() {
    if (watchRef.current) {
      watchRef.current.remove();
      watchRef.current = null;
    }
  }

  React.useEffect(() => {
    return () => {
      // cleanup on unmount
      if (watchRef.current) watchRef.current.remove();
    };
  }, []);

  return {
    permissionStatus,
    location,
    error,
    requestPermission,
    getCurrentLocation,
    startWatch,
    stopWatch,
  };
}
