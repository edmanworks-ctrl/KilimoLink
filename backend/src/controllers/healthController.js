export const healthController = (req, res) => {
  res.json({ status: 'healthy', service: 'KilimoLink backend' });
};
