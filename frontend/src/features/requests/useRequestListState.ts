import { useEffect, useState } from "react";
import type { RequestCategory, RequestListParams, RequestStatus } from "./requestTypes";

export function useRequestListState(defaultStatus: RequestStatus | "" = "") {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<RequestStatus | "">(defaultStatus);
  const [category, setCategory] = useState<RequestCategory | "">("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortBy, setSortBy] = useState<RequestListParams["sortBy"]>("updatedAt");
  const [sortDirection, setSortDirection] = useState<RequestListParams["sortDirection"]>("desc");

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timeoutId);
  }, [searchInput]);

  const params: RequestListParams = {
    page,
    pageSize,
    search: debouncedSearch || undefined,
    status: status || undefined,
    category: category || undefined,
    sortBy,
    sortDirection,
  };

  function handleStatusChange(value: RequestStatus | "") {
    setStatus(value);
    setPage(1);
  }

  function handleCategoryChange(value: RequestCategory | "") {
    setCategory(value);
    setPage(1);
  }

  function handlePageSizeChange(value: number) {
    setPageSize(value);
    setPage(1);
  }

  function handleSortChange(column: RequestListParams["sortBy"]) {
    if (sortBy === column) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(column);
      setSortDirection("asc");
    }
    setPage(1);
  }

  function clearFilters() {
    setSearchInput("");
    setDebouncedSearch("");
    setStatus(defaultStatus);
    setCategory("");
    setPage(1);
  }

  return {
    searchInput,
    status,
    category,
    params,
    setSearchInput,
    setPage,
    handleStatusChange,
    handleCategoryChange,
    handlePageSizeChange,
    handleSortChange,
    clearFilters,
  };
}
