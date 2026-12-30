import { useEffect, useState } from "react";

const useDebounce = <T,>(value: T, delay = 500): T => {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
};

export default useDebounce;



// Example 

// // const UserSearch = () => {
// //   const [search, setSearch] = useState("");
// //   const debouncedSearch = useDebounce(search, 500);

// //   const { data, loading } = useFetch(
// //     debouncedSearch ? `/users?search=${debouncedSearch}` : null
// //   );

// //   return (
// //     <>
// //       <input
// //         type="text"
// //         value={search}
// //         onChange={(e) => setSearch(e.target.value)}
// //         placeholder="Search users..."
// //       />

// //       {loading && <p>Loading...</p>}
// //       {data && <pre>{JSON.stringify(data, null, 2)}</pre>}
// //     </>
// //   );
// // };
