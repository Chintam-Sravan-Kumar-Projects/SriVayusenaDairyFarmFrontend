import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Box, Button, Heading, HStack, Select, Table, TableContainer, Tbody, Td, Th, Thead, Tr, Text, VStack } from "@chakra-ui/react";
import { DeleteIcon, DownloadIcon } from "@chakra-ui/icons";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import axios from "axios";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { url2 } from "../../../Redux/Api/api";
import { deleteExistingproducedmilkEntry } from "../../../Redux/Slices/producedmilkSlice";

const toISODate = (value) => {
  if (!value) return "";
  const match = String(value).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (match) return `${match[3]}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}`;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString().slice(0, 10);
};
const displayDate = (value) => {
  if (!value) return "—";
  const [y, m, d] = value.split("-");
  return `${d}/${m}/${y}`;
};

export default function DateShiftMilkStats({ token, cowData = [] }) {
  const dispatch = useDispatch();
  const [entries, setEntries] = useState([]);
  const [selectedDate, setSelectedDate] = useState(() => {
    const n = new Date();
    return new Date(n.getTime() - n.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  });
  const [selectedShift, setSelectedShift] = useState("morning");
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const cowNames = useMemo(() => {
    const map = new Map();
    (cowData || []).forEach((cow) => map.set(String(cow._id), cow.name));
    return map;
  }, [cowData]);

  const fetchEntries = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const response = await axios.get(`${url2}/producedmilk`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = response.data;
      setEntries(Array.isArray(body) ? body : body?.milkcollections || body?.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load milk records.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);

  const rows = useMemo(() => entries
    .filter((entry) => toISODate(entry.date) === selectedDate &&
      String(entry.shift || "").trim().toLowerCase() === selectedShift)
    .map((entry) => {
      const cowId = typeof entry.cowId === "object" ? entry.cowId?._id : entry.cowId;
      const name = typeof entry.cowId === "object" ? entry.cowId?.name : "";
      return { ...entry, cowName: name || cowNames.get(String(cowId)) || "Unknown cow", litres: Number(entry.litter) || 0 };
    }), [entries, selectedDate, selectedShift, cowNames]);

  const totalLitres = rows.reduce((sum, row) => sum + row.litres, 0);

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete this ${row.litres} L milk entry for ${row.cowName}?`)) return;
    setDeletingId(row._id);
    try {
      const result = await dispatch(deleteExistingproducedmilkEntry({ id: row._id, token }));
      if (deleteExistingproducedmilkEntry.fulfilled.match(result)) {
        setEntries((current) => current.filter((item) => item._id !== row._id));
        toast.success("Milk entry deleted.");
      } else {
        toast.error("Could not delete this milk entry.");
      }
    } catch {
      toast.error("Could not delete this milk entry.");
    } finally {
      setDeletingId("");
    }
  };

  const downloadPDF = () => {
    if (!rows.length) return toast.info("No records for the selected date and shift.");
    const doc = new jsPDF("p", "pt", "a4");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(17);
    doc.text("Sri Vayusena Dairy Farm", 297.5, 40, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text("Date & Shift-wise Milk Statistics", 297.5, 59, { align: "center" });
    doc.text(`Date: ${displayDate(selectedDate)}`, 40, 85);
    doc.text(`Shift: ${selectedShift === "morning" ? "Morning" : "Evening"}`, 40, 102);
    autoTable(doc, {
      startY: 118,
      head: [["S.No.", "Cow Name", "Milk (L)"]],
      body: rows.map((r, i) => [i + 1, r.cowName, r.litres.toFixed(2)]),
      foot: [["", "Total Milk", `${totalLitres.toFixed(2)} L`]],
      theme: "grid",
      styles: { font: "helvetica", fontSize: 9, cellPadding: 6 },
      headStyles: { fillColor: [35, 115, 125] },
      footStyles: { fontStyle: "bold" },
    });
    doc.save(`Milk-Stats-${selectedDate}-${selectedShift}.pdf`);
  };

  return (
    <Box mt={6} p={{ base: 3, md: 5 }} borderWidth="1px" borderRadius="lg">
      <VStack align="stretch" spacing={4}>
        <Heading size="md">Date &amp; Shift-wise Milk Statistics</Heading>
        <HStack align="end" spacing={3} flexWrap="wrap">
          <Box>
            <Text mb={1} fontSize="sm" fontWeight="medium">Select Date</Text>
            <input type="date" aria-label="Select date" value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{ border: "1px solid #CBD5E0", borderRadius: 6, padding: 8 }} />
          </Box>
          <Box minW="160px">
            <Text mb={1} fontSize="sm" fontWeight="medium">Select Shift</Text>
            <Select value={selectedShift} onChange={(e) => setSelectedShift(e.target.value)}>
              <option value="morning">Morning</option>
              <option value="evening">Evening</option>
            </Select>
          </Box>
          <Button onClick={fetchEntries} isLoading={loading} variant="outline">Refresh</Button>
          <Button leftIcon={<DownloadIcon />} colorScheme="teal" onClick={downloadPDF} isDisabled={!rows.length}>Download PDF</Button>
        </HStack>
        <HStack justify="space-between" flexWrap="wrap">
          <Text fontWeight="semibold">{displayDate(selectedDate)} — {selectedShift === "morning" ? "Morning" : "Evening"}</Text>
          <Text fontWeight="bold" color="teal.600">Total Milk: {totalLitres.toFixed(2)} L</Text>
        </HStack>
        <TableContainer>
          <Table size="sm" variant="striped">
            <Thead><Tr><Th>Cow Name</Th><Th isNumeric>Milk (L)</Th><Th>Record Date</Th><Th textAlign="center">Action</Th></Tr></Thead>
            <Tbody>
              {rows.map((row) => <Tr key={row._id}>
                <Td>{row.cowName}</Td><Td isNumeric>{row.litres.toFixed(2)}</Td><Td>{row.date || "—"}</Td>
                <Td textAlign="center"><Button size="xs" colorScheme="red" variant="ghost" leftIcon={<DeleteIcon />}
                  isLoading={deletingId === row._id} onClick={() => handleDelete(row)}>Delete</Button></Td>
              </Tr>)}
              {!rows.length && <Tr><Td colSpan={4} textAlign="center" py={5}>{loading ? "Loading milk records..." : "No milk entries found for this date and shift."}</Td></Tr>}
            </Tbody>
          </Table>
        </TableContainer>
        <Text fontSize="xs" color="gray.500">Delete uses the same database record ID as the cow-wise table.</Text>
      </VStack>
    </Box>
  );
}
