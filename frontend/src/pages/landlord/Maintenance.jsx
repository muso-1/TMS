import { useEffect, useState } from "react";
import {
  listMaintenance,
  createMaintenance,
} from "../../api/maintenance";

export default function Maintenance() {
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState({
    description: "",
    status: "open",
  });
  const [loading, setLoading] = useState(false);
  const [loadingRecords, setLoadingRecords] = useState(true);

  // Fetch maintenance records
  useEffect(() => {
    const loadMaintenance = async () => {
      try {
        setLoadingRecords(true);

        const data = await listMaintenance();

        setRecords(data);
      } catch (error) {
        console.error("Error loading maintenance records:", error);
      } finally {
        setLoadingRecords(false);
      }
    };

    loadMaintenance();
  }, []);

  // Handle form changes
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Add maintenance record
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const data = await createMaintenance(form);

      setRecords((currentRecords) => [
        ...currentRecords,
        data,
      ]);

      setForm({
        description: "",
        status: "open",
      });
    } catch (error) {
      console.error("Error adding maintenance record:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold mb-4">
        Maintenance
      </h1>

      {/* Records Table */}
      <table className="w-full border mb-6">
        <thead>
          <tr className="bg-gray-200">
            <th className="p-2 text-left">ID</th>
            <th className="p-2 text-left">Description</th>
            <th className="p-2 text-left">Status</th>
          </tr>
        </thead>

        <tbody>
          {loadingRecords ? (
            <tr>
              <td
                colSpan="3"
                className="p-4 text-center"
              >
                Loading maintenance records...
              </td>
            </tr>
          ) : records.length === 0 ? (
            <tr>
              <td
                colSpan="3"
                className="p-4 text-center"
              >
                No maintenance records found.
              </td>
            </tr>
          ) : (
            records.map((record) => (
              <tr
                key={record.id}
                className="border-t"
              >
                <td className="p-2">
                  {record.id}
                </td>

                <td className="p-2">
                  {record.description}
                </td>

                <td className="p-2">
                  {record.status}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* Add Maintenance Record */}
      <form
        onSubmit={handleSubmit}
        className="space-y-3 max-w-md"
      >
        <input
          type="text"
          name="description"
          value={form.description}
          placeholder="Maintenance description"
          onChange={handleChange}
          className="border p-2 w-full"
          required
        />

        <select
          name="status"
          value={form.status}
          onChange={handleChange}
          className="border p-2 w-full"
        >
          <option value="open">
            Open
          </option>

          <option value="in-progress">
            In Progress
          </option>

          <option value="completed">
            Completed
          </option>
        </select>

        <button
          type="submit"
          className="bg-green-500 text-white px-4 py-2 rounded"
          disabled={loading}
        >
          {loading
            ? "Saving..."
            : "Add Record"}
        </button>
      </form>
    </div>
  );
}