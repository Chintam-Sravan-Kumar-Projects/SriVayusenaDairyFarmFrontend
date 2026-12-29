"use client";

import React, { useEffect, useState } from "react";
import {
	Table,
	TableHeader,
	TableColumn,
	TableBody,
	TableRow,
	TableCell,
	Input,
	Button,
	DropdownTrigger,
	Dropdown,
	DropdownMenu,
	DropdownItem,
	Chip,
	User,
	Pagination,
	Progress,
} from "@nextui-org/react";
import { PlusIcon } from "../../User/UserTable/PlusIcon";
import { VerticalDotsIcon } from "../../User/UserTable/VerticalDotsIcon";
import { SearchIcon } from "../../User/UserTable/SearchIcon";
import { ChevronDownIcon } from "../../User/UserTable//ChevronDownIcon";
import { columns } from "./data";
import { capitalize } from "../../User/UserTable/utils";
import { useDispatch, useSelector } from "react-redux";

import { Select, SelectItem } from "@nextui-org/react";
import { color } from "framer-motion";
import { Heading, useDisclosure } from "@chakra-ui/react";
import { Loader } from "../../../Components/Loader";
import {
	deleteExistingproducedmilkEntry,
	getproducedmilkDetails,
} from "../../../Redux/Slices/producedmilkSlice";
import { toast } from "react-toastify";
import MoreInfoModal from "../../../Components/models/MoreInfoModel2";
import { DeleteConfirmationModal } from "../../../Components/models/DeleteModel";
import ProducedmilkReportModal from "./ReportGenerator";
import DateShiftMilkStats from "./DateShiftMilkStats";
import { getcowsDetails } from "../../../Redux/Slices/cowSlice";

const statusColorMap = {
	active: "success",
	paused: "danger",
	vacation: "warning",
};

const INITIAL_VISIBLE_COLUMNS = [
	"date",
	"shift",
	"litter",
	"actions",
];

function ProducedmilkDashboard() {
	const dispatch = useDispatch();
	// store data
	const { data, loading, error } = useSelector((state) => state.producedmilk);
	const { token, user } = useSelector((state) => state.auth);
	useEffect(() => {
			dispatch(getcowsDetails(token));
		  }, [dispatch, token]);
	
	const { cowData } = useSelector((state) => state.cow);

	const users = data == null ? [] : data;

	const [filterValue, setFilterValue] = React.useState("");
	const [selectedKeys, setSelectedKeys] = React.useState(new Set([]));
	const [visibleColumns, setVisibleColumns] = React.useState(
		new Set(INITIAL_VISIBLE_COLUMNS)
	);
	const [statusFilter, setStatusFilter] = React.useState("all");
	const [rowsPerPage, setRowsPerPage] = React.useState(20);
	const [sortDescriptor, setSortDescriptor] = React.useState({
		column: "age",
		direction: "ascending",
	});
	const [dateValues, setDateValues] = useState({
		startDate: "",
		endDate: "",
	});
	const [minDate, setMinDate] = useState(""); // Set initial min date
	const [maxDate, setMaxDate] = useState(""); // Set initial max date
	const [page, setPage] = React.useState(1);
	const [producedmilkStats, setproducedmilkStats] = React.useState([
		{
			fat: 0,
			snf: 0,
			degree: 0,
			water: 0,
			totalLitters: 0,
			totalEntries: 0,
		},
	]);
	const [statUserName, setStatUserName] = React.useState("data not available");
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [isDeleteModalOpen, setDeleteModalOpen] = useState(false);
	const [viewDetails, setViewDetails] = React.useState(null);

	const [selectedDeleteItem, setSelectedDeleteItem] = React.useState(null);

	const hasSearchFilter = Boolean(filterValue);

	const handleView = (item) => {
		setViewDetails(item);
		openModal();
	};
	const openModal = () => {
		setIsModalOpen(true);
	};

	const closeModal = () => {
		setIsModalOpen(false);
	};

	// delete Producedmilk entry
	
	const handleDeleteEntry = (item) => {
		
		const id = item._id;
		dispatch(deleteExistingproducedmilkEntry({ id, token }));
	};
	const openDeleteModal = (item) => {
		setDeleteModalOpen(true);
		setSelectedDeleteItem(item);
		
	};

	const handleSelectcow = (e) => {
		const payload = e.target.value;

		dispatch(getproducedmilkDetails({ value: payload, token }));

		findName(e.target.value, filteredItems);
	};

	const findName = (value, filteredItems) => {
		let x = cowData.forEach((user) => {
			if (user._id == value) {
				setStatUserName(user.name);
			}
		});
	};

	const handleDateChange = (event, dateType) => {
		event.stopPropagation();

		const { value } = event.target;

		// Ensurem that the date is in the correct format (YYYY-MM-DD)
		const formattedDate = new Date(value).toISOString().split("T")[0];

		setDateValues((prevValues) => ({
			...prevValues,
			[dateType]: formattedDate,
		}));
	};

	const headerColumns = React.useMemo(() => {
		if (visibleColumns === "all") return columns;

		return columns.filter((column) =>
			Array.from(visibleColumns).includes(column.uid)
		);
	}, [visibleColumns]);

	const filteredItems = React.useMemo(() => {
		let filteredUsers = [...users];

		if (hasSearchFilter) {
			filteredUsers = filteredUsers.filter((user) =>
				user.name.toLowerCase().includes(filterValue.toLowerCase())
			);
		}
		if (
			statusFilter !== "all" &&
			Array.from(statusFilter).length !== statusOptions.length
		) {
			filteredUsers = filteredUsers.filter((user) =>
				Array.from(statusFilter).includes(user.status)
			);
		}

		return filteredUsers;
	}, [users, filterValue, statusFilter]);

	const pages = Math.ceil(filteredItems.length / rowsPerPage);

	const items = React.useMemo(() => {
		const start = (page - 1) * rowsPerPage;
		const end = start + rowsPerPage;
		return filteredItems.slice(start, end);
	}, [page, filteredItems, rowsPerPage]);

	const sortedItems = React.useMemo(() => {
		return [...items]
			.sort((a, b) => {
				const first = a[sortDescriptor.column];
				const second = b[sortDescriptor.column];
				const cmp = first < second ? -1 : first > second ? 1 : 0;

				return sortDescriptor.direction === "descending" ? -cmp : cmp;
			})
			.filter((item) => {
				const createdDateObj = item.date
				
				let start = parseInt(dateValues.startDate.split('-').join(''));
				let end = parseInt(dateValues.endDate.split('-').join(''));
				let createddate = parseInt(createdDateObj.slice(0, 10).split('/').reverse().join(''));

				if (dateValues.startDate !== "" && dateValues.endDate !== "") {
					if (createddate >= start && createddate <= end) {
						return item
					}
				} else {
					return item
				}
			});
	}, [sortDescriptor, items, dateValues]);

	const datePiker = React.useMemo(() => {
		const currentDate = new Date();
		const twentyDaysAgo = new Date(currentDate);
		twentyDaysAgo.setDate(currentDate.getDate() - 20);
		setMinDate(new Date(twentyDaysAgo).toISOString().split("T")[0]);
		setMaxDate(new Date(currentDate).toISOString().split("T")[0]);
	}, []);

	const renderCell = React.useCallback((user, columnKey) => {
		const cellValue = user[columnKey];

		switch (columnKey) {
			case "name":
				return (
					<User
						avatarProps={{ radius: "lg", src: user.avatar }}
						description={user.email}
						name={cellValue}
					>
						{user.email}
					</User>
				);
			case "role":
				return (
					<div className="flex flex-col">
						<p className="text-bold text-small capitalize">{cellValue}</p>
						<p className="text-bold text-tiny capitalize text-default-400">
							{user.team}
						</p>
					</div>
				);
			case "status":
				return (
					<Chip
						className="capitalize"
						color={statusColorMap[user.status]}
						size="sm"
						variant="flat"
					>
						{cellValue}
					</Chip>
				);
			case "actions":
				return (
					<div className="relative flex justify-end items-center gap-2">
						<Dropdown>
							<DropdownTrigger>
								<Button isIconOnly size="sm" variant="light">
									<VerticalDotsIcon className="text-default-300" />
								</Button>
							</DropdownTrigger>
							<DropdownMenu>
								<DropdownItem onClick={() => handleView(user)}>
									View
								</DropdownItem>
								<DropdownItem onClick={() => handleView(user)}>
									Edit
								</DropdownItem>
								<DropdownItem onClick={() => openDeleteModal(user)}>
									Delete
								</DropdownItem>
							</DropdownMenu>
						</Dropdown>
					</div>
				);
			default:
				return cellValue;
		}
	}, []);

	const onNextPage = React.useCallback(() => {
		if (page < pages) {
			setPage(page + 1);
		}
	}, [page, pages]);

	const onPreviousPage = React.useCallback(() => {
		if (page > 1) {
			setPage(page - 1);
		}
	}, [page]);

	const onRowsPerPageChange = React.useCallback((e) => {
		consoe.log("row per page", e);
		setRowsPerPage(Number(e.target.value));
		setPage(1);
	}, []);

	const onSearchChange = React.useCallback((value) => {
		if (value) {
			setFilterValue(value);
			setPage(1);
		} else {
			setFilterValue("");
		}
	}, []);

	const onClear = React.useCallback(() => {
		setFilterValue("");
		setPage(1);
	}, []);
  const getproducedmilkStats = React.useMemo(() => {
		let stats = [...sortedItems];
		let [totalFat, totalSnf, totalWater, totalDegree, totalLitters] = [
			0, 0, 0, 0, 0,
		];
		 const tItems = stats.length;
     const totalEntries = stats.length;
    const sumFat = stats.reduce((acc, item) => acc + item.fat, 0);
    const sumSnf = stats.reduce((acc, item) => acc + item.snf, 0);
    const sumDegree = stats.reduce((acc, item) => acc + item.degree, 0);
    const sumWater = stats.reduce((acc, item) => acc + parseFloat(item.water), 0);
    const sumTotal = stats.reduce((acc, item) => acc + item.litter, 0);
    const sumAmount =stats.reduce ((acc,item)=> acc+item.calculatedAmount,0)
    const sumRate = stats.reduce((acc,item)=>acc + item.rate,0);
    if(stats ==[])
      return [{ fat: 0, snf: 0, degree: 0, water: 0, avgRate, totalLitters: 0,sumAmount }];
    return [{
      fat: (sumFat / totalEntries).toFixed(1),
      snf: (sumSnf / totalEntries).toFixed(2),
      degree: (sumDegree / totalEntries).toFixed(1),
      water: (sumWater / totalEntries).toFixed(1),
      avgRate: (sumRate/totalEntries).toFixed(2),
      totalLitters: sumTotal.toFixed(3),
      sumAmount,
      totalEntries,
    }];
		 function roundUpToDecimalPlaces(number, decimalPlaces) {
			const multiplier = Math.pow(10, decimalPlaces);
			return Math.floor(number * multiplier) / multiplier;
		}
	}, [dateValues, sortedItems]);
		const topContent = React.useMemo(() => {
			// Check if cowData is empty
			if (!cowData || cowData.length === 0) {
			return (
				<div className="p-4">
				<Progress size="sm" isIndeterminate aria-label="Loading cow data..." />
				</div>
			);
			}
		
			return (
			<>
				<div className="flex={['column', 'column', 'row']} gap-4">
				<div className="flex justify-between gap-4 items-end flex={['row', 'column', 'column']}">
					{/* Filter by Date */}
					<div className="flex justify-between gap-2 items-end">
					<Input
						size="sm"
						name="startDate"
						min={minDate}
						type="date"
						value={dateValues.startDate}
						onChange={(e) => handleDateChange(e, "startDate")}
						className="max-w-22"
						label="Select start date"
						placeholder="Select start Date"
						labelPlacement="outside"
					/>
		
					<Input
						size="sm"
						name="endDate"
						min={minDate}
						type="date"
						value={dateValues.endDate}
						onChange={(e) => handleDateChange(e, "endDate")}
						className="max-w-22"
						label="Select end date"
						placeholder="Select end Date"
						labelPlacement="outside"
					/>
					</div>
		
					{/* Right side buttons */}
					<div className="flex sm:flex-row gap-3 md:flex-row">
					<div>
						<ProducedmilkReportModal
						reportData={sortedItems}
						dateValues={dateValues}
						/>
					</div>
					<div>
						<Dropdown>
						<DropdownTrigger className="hidden sm:flex">
							<Button
							endContent={<ChevronDownIcon className="text-small" />}
							variant="flat"
							>
							Columns
							</Button>
						</DropdownTrigger>
						<DropdownMenu
							disallowEmptySelection
							aria-label="Table Columns"
							closeOnSelect={false}
							selectedKeys={visibleColumns}
							selectionMode="multiple"
							onSelectionChange={setVisibleColumns}
							emptyContent="data not available"
						>
							{columns.map((column) => (
							<DropdownItem key={column.uid} className="capitalize">
								{capitalize(column.name)}
							</DropdownItem>
							))}
						</DropdownMenu>
						</Dropdown>
					</div>
					</div>
				</div>
		
				{/* New row */}
				<div className="flex justify-between gap-1.5 items-center mt-2 p-2">
					<span className="text-default-400 text-small">
					Total {sortedItems.length} Entries
					</span>
					{cowData.length === 0 ? (
					<Progress
						size="sm"
						isIndeterminate
						aria-label="Loading..."
						className="max-w-md"
					/>
					) : (
					<Select
						size={"sm"}
						label="Select an cow"
						className="max-w-xs"
						name="cowId"
						onChange={(e) => handleSelectcow(e)}
					>
						{cowData.map((user) => (
						<SelectItem key={user._id} value={user._id}>
							{user.name}
						</SelectItem>
						))}
					</Select>
					)}
		
					<label className="flex items-center text-default-400 text-small">
					{/* Optional: Rows per page */}
					</label>
				</div>
				</div>
			</>
			);
		}, [
			filterValue,
			statusFilter,
			visibleColumns,
			onRowsPerPageChange,
			users ? users.length : 0,
			onSearchChange,
			hasSearchFilter,
			dateValues,
			cowData, // add cowData so that it recomputes when cowData changes
		]);
		
	const bottomContent = React.useMemo(() => {
		return (
			<div className="py-2 px-2 flex justify-between items-center">
				<span className="w-[30%] text-small text-default-400">
					{selectedKeys === "all"
						? "All items selected"
						: `${selectedKeys.size} of ${filteredItems.length} selected`}
				</span>
				<Pagination
					isCompact
					showControls
					showShadow
					color="primary"
					page={page}
					total={pages}
					onChange={() => setPage}
				/>
				<div className="hidden sm:flex w-[30%] justify-end gap-2">
					<Button
						isDisabled={pages === 1}
						size="sm"
						variant="flat"
						onClick={onPreviousPage}
					>
						Previous
					</Button>
					<Button
						isDisabled={pages === 1}
						size="sm"
						variant="flat"
						onClick={onNextPage}
					>
						Next
					</Button>
				</div>
			</div>
		);
	}, [selectedKeys, items.length, page, pages, hasSearchFilter]);


	return (
		<>
			{
				<MoreInfoModal
				
					isOpen={isModalOpen}
					onClose={closeModal}
					details={viewDetails}
				/>
				
			}
			{
				<DeleteConfirmationModal
					isOpen={isDeleteModalOpen}
					onClose={() => setDeleteModalOpen(false)}
					onDelete={handleDeleteEntry}
					item={selectedDeleteItem}
				/>
			}

			{cowData.length ? (
				<Table
					aria-label=" table with custom cells, pagination and sorting"
					isHeaderSticky
					bottomContent={bottomContent}
					bottomContentPlacement="outside"
					classNames={{
						wrapper: "max-h-[382px]",
					}}
					selectedKeys={selectedKeys}
					selectionMode="multiple"
					sortDescriptor={sortDescriptor}
					topContent={topContent}
					topContentPlacement="outside"
					onSelectionChange={setSelectedKeys}
					onSortChange={setSortDescriptor}
				>
					<TableHeader columns={headerColumns}>
						{(column) => (
							<TableColumn
								key={column.uid}
								align={column.uid === "actions" ? "center" : "start"}
								allowsSorting={column.sortable}
							>
								{column.name}
							</TableColumn>
						)}
					</TableHeader>

					<TableBody
						emptyContent={
							loading
								? "...Loading"
								: data && data.length == 0
								? "Entry not found"
								: "data not available"
						}
						items={sortedItems}
					>
						{(item) => (
							<TableRow key={item._id}>
								{(columnKey) => (
									<TableCell>{renderCell(item, columnKey)}</TableCell>
								)}
							</TableRow>
						)}
					</TableBody>
				</Table>
			) : (
				<div style={{ display: "flex", flexDirection: "columns" }}>
					<Heading color={"tomato"} m={"auto"}>
						{cowData.err}{" "}
						<p style={{ fontSize: "20px", color: "blue" }}>
							Please try again..!
						</p>
					</Heading>
				</div>
			)}

			{/* //Arithmatic table  */}
			<div>
				{cowData.length ? (
					<Table aria-label=" static collection table">
						<TableHeader>
							<TableColumn>Cow Name</TableColumn>
							<TableColumn>Total Entries</TableColumn>
							{/* <TableColumn>Avg FAT</TableColumn>
							<TableColumn>Avg SNF</TableColumn>
							<TableColumn>Avg Degree / %</TableColumn> */}
							<TableColumn>Total Milk / L</TableColumn>
              
						</TableHeader>
						<TableBody
							emptyContent={
								loading || producedmilkStats == [] ? "...Loading" : "No Entry Found"
							}
							items={getproducedmilkStats}
						>
							{(items) => (
								<TableRow key={items.totalEntries}>
									<TableCell>{statUserName || 0}</TableCell>
									<TableCell>{items.totalEntries || 0}</TableCell>
									{/* <TableCell>{items.fat || 0}</TableCell>
									<TableCell>{items.snf || 0}</TableCell>
									<TableCell>{items.degree || 0} %</TableCell> */}
									<TableCell>{items.totalLitters || 0} Li</TableCell>
                  
								</TableRow>
							)}
						</TableBody>
					</Table>
				) : (
					""
				)}
			</div>

			<DateShiftMilkStats token={token} cowData={cowData} />
			
		</>
	);
}

export default ProducedmilkDashboard;
