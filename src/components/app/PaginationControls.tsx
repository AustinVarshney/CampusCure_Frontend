import { Pagination } from 'antd';
import { DEFAULT_PAGE_SIZE } from '@/lib/pagination';

interface PaginationControlsProps {
  currentPage: number;
  total: number;
  onChange: (page: number) => void;
}

const PaginationControls = ({
  currentPage,
  total,
  onChange,
}: PaginationControlsProps) => {
  if (total <= DEFAULT_PAGE_SIZE) return null;

  return (
    <div className="flex justify-center pt-2">
      <Pagination
        aria-label="Pagination"
        current={currentPage}
        total={total}
        pageSize={DEFAULT_PAGE_SIZE}
        showSizeChanger={false}
        hideOnSinglePage
        onChange={onChange}
      />
    </div>
  );
};

export default PaginationControls;
